import XCTest

/// Проверки iOS-версии настоящими касаниями, поворотами и кнопкой «Домой». Запускает их phone_ios.sh.
/// Внутри игры работает phone.js: он пишет журнал log.txt, а этот код выполняет его просьбы SHOT, TURN и TAP
final class TouchTests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.oppositehearts.game")
    private let env = ProcessInfo.processInfo.environment
    private lazy var dir = URL(fileURLWithPath: env["OH_TESTS"]!, isDirectory: true)
    private lazy var out = URL(fileURLWithPath: env["OH_OUT"]!, isDirectory: true)
    private var seen = 0, last = "", pre = "", bad = 0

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

    private func start(_ stage: Int) {
        ask("close_app", 60)
        clean()
        try? Data("__phone(\(stage));".utf8).write(to: dir.appendingPathComponent("z_run.js"))
        note("== этап \(stage)")
        open()
    }

    /// Запускает игру сценарий на компьютере. Медленный старт симулятора тогда не обрывает всю проверку, его можно повторить
    private func open() {
        for i in 1...3 {
            ask("start_app", 90)
            if app.wait(for: .runningForeground, timeout: 60) { return }
            note("попытка \(i): за минуту игра не появилась на экране, состояние \(app.state.rawValue)")
        }
        bad += 1
    }

    private func lines() -> [String] {
        ((try? String(contentsOf: dir.appendingPathComponent("log.txt"), encoding: .utf8)) ?? "").components(separatedBy: "\n").compactMap { l in
            l.range(of: "## ").map { String(l[$0.upperBound...]) }
        }
    }

    /// Читает журнал и выполняет просьбы страницы, пока не встретится строка с таким началом
    @discardableResult private func follow(_ want: String, _ sec: TimeInterval) -> Bool {
        let end = Date().addingTimeInterval(sec)
        while Date() < end {
            let all = lines()
            while seen < all.count {
                let line = all[seen]
                seen += 1
                if !line.hasPrefix("NOW") { note(line) }
                if line.hasPrefix("SHOT ") {
                    shot(pre + line.dropFirst(5))
                } else if line == "TURN wide" {
                    XCUIDevice.shared.orientation = .landscapeLeft
                } else if line == "TURN tall" {
                    XCUIDevice.shared.orientation = .portrait
                } else if line.hasPrefix("TAP ") {
                    let p = line.split(separator: " ").dropFirst().compactMap { Double($0) }, k = Double(XCUIScreen.main.screenshot().image.scale)
                    app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p[0] / k, dy: p[1] / k)).tap()
                }
                if line.hasPrefix(want) {
                    last = String(line.dropFirst(want.count)).trimmingCharacters(in: .whitespaces)
                    return true
                }
            }
            usleep(300_000)
        }
        last = ""
        bad += 1
        note("НЕ ДОЖДАЛСЯ «\(want)» за \(Int(sec)) с")
        return false
    }

    private func now() -> String { lines().last { $0.hasPrefix("NOW") } ?? "" }

    private func place(_ s: String) -> String {
        guard let a = s.range(of: " at ") else { return s }
        return String(s[a.upperBound...]).components(separatedBy: " sound").first ?? ""
    }

    /// Просьба сценарию на компьютере: запустить игру или закрыть процесс. Выполнив её, он удаляет файл
    private func ask(_ what: String, _ sec: Int = 10) {
        try? Data().write(to: dir.appendingPathComponent(what))
        for _ in 0..<sec * 4 where FileManager.default.fileExists(atPath: dir.appendingPathComponent(what).path) { usleep(250_000) }
    }

    @discardableResult private func press(_ names: [String], _ sec: TimeInterval = 12) -> Bool {
        let q = app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@", names))
        let e = q.firstMatch
        guard e.waitForExistence(timeout: sec) else {
            note("НЕТ КНОПКИ \(names)")
            try? Data(app.debugDescription.utf8).write(to: out.appendingPathComponent("screen_\(names[0]).txt"))
            return false
        }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        return true
    }

    // MARK: - Проверки

    func testGame() throws {
        XCUIDevice.shared.orientation = .portrait
        start(1)
        follow("DONE 1", 300)
        if env["OH_QUICK"] == nil {
            start(2)
            follow("DONE 2", 400)
            start(3)
            follow("DONE 3", 1200)
        }
        start(4)
        follow("LEFT at", 120)
        var left = last
        follow("DONE 4", 10)
        start(5)
        follow("CONTINUED at", 60)
        check("после закрытия игра продолжается с того же места", last, left)
        follow("DONE 5", 30)

        note("-- игра настоящими касаниями")
        start(9)
        follow("REAL TAPS", 300)
        check("каждое касание сработало", last, "24 of 24, lost []")
        follow("DONE 9", 20)

        note("-- система закрывает движок страниц посреди истории")
        start(6)
        follow("WAITING at", 60)
        left = last
        pre = "engine_"
        ask("kill_engine")
        follow("RESUMED at", 60)
        check("история открылась на той же реплике", last.components(separatedBy: " menu").first ?? "", left)
        follow("DONE 6", 20)
        pre = ""

        note("-- свернуть и вернуться")
        start(6)
        follow("WAITING at", 60)
        left = last
        XCUIDevice.shared.press(.home)
        sleep(4)
        check("игра в фоне", app.state == .runningForeground ? "на экране" : "в фоне", "в фоне")
        note(lines().last { $0.hasPrefix("page") } ?? "страница не сообщила о скрытии")
        shot("home")
        app.activate()
        sleep(4)
        check("вернулась на то же место", place(now()), left)
        note(now())

        note("-- система выгружает свёрнутую игру из памяти")
        XCUIDevice.shared.press(.home)
        sleep(5)
        clean()
        ask("kill_app")
        sleep(1)
        note("состояние после выгрузки: \(app.state.rawValue)")
        pre = "killed_"
        open()
        if follow("RESUMED at", 40) {
            check("открылась на той же реплике", last.components(separatedBy: " menu").first ?? "", left)
        }
        follow("DONE 6", 20)
        pre = ""

        note("-- перенос сохранений через системные окна")
        start(4)
        follow("DONE 4", 120)
        start(8)
        follow("ASKED to save", 60)
        sleep(4)
        shot("system_share")
        if !press(["Save to Files", "Сохранить в Файлы"], 4) {
            app.swipeUp()
            press(["Save to Files", "Сохранить в Файлы"])
        }
        sleep(4)
        shot("system_save")
        press(["Save", "Сохранить", "Replace"])
        sleep(2)
        shot("system_saved")
        follow("ASKED to open", 60)
        sleep(4)
        shot("system_open")
        let file = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'OppositeHearts_'")).firstMatch
        if file.waitForExistence(timeout: 10) { file.tap() } else {
            note("файла не видно")
            try? Data(app.debugDescription.utf8).write(to: out.appendingPathComponent("screen_open.txt"))
        }
        sleep(1)
        shot("system_opened")
        follow("DONE 8", 60)

        note("== конец, плохого: \(bad)")
        XCTAssertEqual(bad, 0)
    }

    // MARK: - Веб-версия на главном экране (phone_ios_pwa.sh)

    /// Нажать в чужой программе на первое, что найдётся с такой надписью. Если не нашлось, записать, что вообще есть на экране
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
        XCUIDevice.shared.orientation = .portrait

        note("-- страница в Safari")
        phase("tab")
        ask("open_url")
        follow("DONE tab", 120)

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
        follow("LEFT at", 600)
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
        follow("CONTINUED at", 180)
        check("без интернета игра продолжается с того же места", last, left)
        follow("DONE offline", 120)
        try? FileManager.default.removeItem(at: dir.appendingPathComponent("off"))

        note("== конец, плохого: \(bad)")
        XCTAssertEqual(bad, 0)
    }
}
