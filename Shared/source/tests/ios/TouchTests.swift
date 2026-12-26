import XCTest

/// То, для чего нужны палец и системные окна: касания, «Поделиться», главный экран. Запускают эти проверки phone_ios.sh и phone_ios_pwa.sh.
/// Внутри игры работает phone.js: он пишет журнал log.txt, а этот код выполняет его просьбы SHOT и TAP.
/// На медленном компьютере управление экраном иногда не отвечает и проверка обрывается, поэтому каждая из них сама по себе и xcodebuild может её повторить
final class TouchTests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.oppositehearts.game")
    private let env = ProcessInfo.processInfo.environment
    private lazy var dir = URL(fileURLWithPath: env["OH_TESTS"]!, isDirectory: true)
    private lazy var out = URL(fileURLWithPath: env["OH_OUT"]!, isDirectory: true)
    private lazy var scale = Double(XCUIScreen.main.screenshot().image.scale)
    private var seen = 0, last = "", bad = 0

    override func setUp() { continueAfterFailure = true }

    // MARK: - Помощники

    private func note(_ s: String) {
        print(s)
        let f = out.appendingPathComponent("log.txt")
        if !FileManager.default.fileExists(atPath: f.path) { FileManager.default.createFile(atPath: f.path, contents: nil) }
        guard let h = try? FileHandle(forWritingTo: f) else { return }
        h.seekToEndOfFile()
        h.write(Data((s + "\n").utf8))
        try? h.close()
    }

    private func check(_ name: String, _ got: String, _ want: String) {
        if got == want, !want.isEmpty { note("ХОРОШО: \(name)") } else { bad += 1; note("ПЛОХО: \(name): «\(got)» вместо «\(want)»") }
    }

    private func shot(_ name: String) {
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: out.appendingPathComponent(name + ".png"))
    }

    /// Снимок и список всего, что есть на экране: по нему видно, как система называет свои кнопки
    private func look(_ a: XCUIApplication, _ name: String) {
        shot(name)
        try? Data(a.debugDescription.utf8).write(to: out.appendingPathComponent("screen_\(name).txt"))
    }

    private func clean() {
        try? Data().write(to: dir.appendingPathComponent("log.txt"))
        seen = 0
    }

    /// Просьба сценарию на компьютере: запустить игру или закрыть её. Выполнив, он удаляет файл
    private func ask(_ what: String, _ sec: Int = 10) {
        try? Data().write(to: dir.appendingPathComponent(what))
        for _ in 0..<sec * 4 where FileManager.default.fileExists(atPath: dir.appendingPathComponent(what).path) { usleep(250_000) }
    }

    private func start(_ stage: Int) {
        try? Data("__phone(\(stage));".utf8).write(to: dir.appendingPathComponent("z_run.js"))
        note("== этап \(stage)")
        for i in 1...3 {
            ask("close_app", 60)
            clean()
            ask("start_app", 130)
            if follow("PAGE \(stage)", 90, must: false) { return }
            note("попытка \(i): страница игры не отозвалась")
        }
        bad += 1
    }

    private func lines() -> [String] {
        ((try? String(contentsOf: dir.appendingPathComponent("log.txt"), encoding: .utf8)) ?? "").components(separatedBy: "\n").compactMap { l in
            l.range(of: "## ").map { String(l[$0.upperBound...]) }
        }
    }

    /// Читает журнал и выполняет просьбы страницы, пока не встретится строка с таким началом
    @discardableResult private func follow(_ want: String, _ sec: TimeInterval, must: Bool = true) -> Bool {
        let end = Date().addingTimeInterval(sec)
        while Date() < end {
            let all = lines()
            while seen < all.count {
                let line = all[seen]
                seen += 1
                if !line.hasPrefix("NOW") { note(line) }
                if line.hasPrefix("SHOT ") {
                    shot(String(line.dropFirst(5)))
                    try? Data().write(to: dir.appendingPathComponent("shot_" + line.dropFirst(5))) // страница ждёт этого файла и только потом идёт дальше
                } else if line.hasPrefix("TAP ") {
                    let p = line.split(separator: " ").dropFirst().compactMap { Double($0) }
                    app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p[0] / scale, dy: p[1] / scale)).tap()
                }
                if line.hasPrefix(want) {
                    last = String(line.dropFirst(want.count)).trimmingCharacters(in: .whitespaces)
                    return true
                }
            }
            usleep(300_000)
        }
        last = ""
        if must {
            bad += 1
            note("НЕ ДОЖДАЛСЯ «\(want)» за \(Int(sec)) с")
        }
        return false
    }

    /// Нажать на первое, что найдётся с такой надписью. Если не нашлось, записать, что вообще есть на экране
    @discardableResult private func tapIn(_ a: XCUIApplication, _ names: [String], _ sec: TimeInterval, must: Bool = true) -> Bool {
        let q = a.descendants(matching: .any).matching(NSPredicate(format: "label IN %@ OR identifier IN %@", names, names))
        let end = Date().addingTimeInterval(sec)
        repeat {
            for e in q.allElementsBoundByIndex where e.exists && e.isHittable {
                e.tap()
                return true
            }
            usleep(400_000)
        } while Date() < end
        if must {
            bad += 1
            note("НЕТ КНОПКИ \(names)")
            look(a, "no_\(names[0])")
        }
        return false
    }

    private func finish() {
        note("== плохого: \(bad)")
        XCTAssertEqual(bad, 0)
    }

    // MARK: - Приложение (phone_ios.sh)

    func testTaps() throws {
        guard env["OH_SITE"] == nil else { throw XCTSkip("Эту проверку запускает phone_ios.sh") }
        // Поворачивать iPad может только палец или рука, приложению система этого не разрешает. Поэтому лёжа он проверяется здесь
        let pad = UIDevice.current.userInterfaceIdiom == .pad
        if pad {
            XCUIDevice.shared.orientation = .landscapeLeft
            sleep(5)
        }
        note("-- игра настоящими касаниями\(pad ? ", экран лежит" : "")")
        start(9)
        follow("REAL TAPS", 420)
        check("каждое касание сработало", last, "24 of 24, lost []")
        follow("DONE 9", 240)
        if pad { XCUIDevice.shared.orientation = .portrait }
        finish()
    }

    func testFiles() throws {
        guard env["OH_SITE"] == nil else { throw XCTSkip("Эту проверку запускает phone_ios.sh") }
        note("-- перенос сохранений через системные окна")
        start(4)
        follow("DONE 4", 240)
        start(8)
        follow("ASKED to save", 90)
        sleep(5)
        look(app, "system_share")
        let files = ["Save to Files", "Сохранить в Файлы"]
        if !tapIn(app, files, 4, must: false) {
            app.swipeUp()
            tapIn(app, files, 12)
        }
        sleep(5)
        look(app, "system_save")
        tapIn(app, ["Save", "Сохранить", "Replace"], 15)
        sleep(2)
        shot("system_saved")
        follow("ASKED to open", 150)
        sleep(5)
        look(app, "system_open")
        let file = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'OppositeHearts_'")).firstMatch
        if file.waitForExistence(timeout: 15) { file.tap() } else {
            bad += 1
            note("файла не видно")
        }
        sleep(1)
        shot("system_opened")
        follow("TAKEN", 150)
        follow("continue true", 30)
        follow("DONE 8", 30)
        finish()
    }

    // MARK: - Веб-версия на главном экране (phone_ios_pwa.sh)

    private func phase(_ name: String) {
        clean()
        try? Data(name.utf8).write(to: dir.appendingPathComponent("phase"))
    }

    private func openIcon(_ board: XCUIApplication) {
        XCUIDevice.shared.press(.home)
        sleep(2)
        let icon = board.icons["Opposite Hearts"].firstMatch
        for _ in 0..<4 where !(icon.exists && icon.isHittable) {
            board.swipeLeft()
            sleep(1)
        }
        shot("pwa_icon")
        if icon.exists { icon.tap() } else { tapIn(board, ["Opposite Hearts"], 3) }
    }

    func testHomeScreen() throws {
        guard env["OH_SITE"] != nil else { throw XCTSkip("Эту проверку запускает phone_ios_pwa.sh") }
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"), board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        try? FileManager.default.removeItem(at: dir.appendingPathComponent("off"))

        note("-- страница в Safari")
        phase("tab")
        ask("open_url", 60)
        follow("DONE tab", 180)
        sleep(8)

        note("-- на главный экран")
        tapIn(safari, ["xmark.circle.fill"], 4, must: false) // при первом запуске подсказка Safari заслоняет его же кнопки
        sleep(1)
        if !tapIn(safari, ["Share", "ShareButton"], 2, must: false) {
            if !tapIn(safari, ["More", "MoreMenuButton"], 5, must: false) { tapIn(safari, ["Page Menu", "PageFormatMenuButton"], 5) }
            sleep(2)
            look(safari, "pwa_more")
            tapIn(safari, ["Share", "ShareButton", "Share…"], 5)
        }
        sleep(3)
        look(safari, "pwa_share")
        let add = ["Add to Home Screen"]
        if !tapIn(safari, add, 2, must: false) {
            safari.swipeUp()
            sleep(1)
            if !tapIn(safari, add, 2, must: false) {
                tapIn(safari, ["View More", "More"], 3, must: false)
                sleep(2)
                look(safari, "pwa_share_more")
                if !tapIn(safari, add, 2, must: false) {
                    safari.swipeUp()
                    sleep(1)
                    tapIn(safari, add, 5)
                }
            }
        }
        sleep(3)
        look(safari, "pwa_add")
        phase("first")
        guard tapIn(safari, ["Add"], 10) else { return XCTFail("значок на главный экран не добавился, дальше проверять нечего") }
        sleep(3)

        note("-- первый запуск значком: игра скачивается сама")
        openIcon(board)
        follow("LEFT at", 700)
        let left = last
        follow("DONE first", 20)

        note("-- интернета нет, игра закрыта и открыта снова")
        try? Data().write(to: dir.appendingPathComponent("off"))
        XCUIDevice.shared.press(.home)
        sleep(2)
        ask("kill_web")
        sleep(1)
        phase("offline")
        openIcon(board)
        follow("CONTINUED at", 300)
        check("без интернета игра продолжается с того же места", last, left)
        follow("DONE offline", 120)
        try? FileManager.default.removeItem(at: dir.appendingPathComponent("off"))

        // Только что открытый главный экран система дорисовывает не сразу, поэтому значок снимается ещё раз, не спеша
        XCUIDevice.shared.press(.home)
        sleep(40)
        shot("pwa_icon_later")
        finish()
    }
}
