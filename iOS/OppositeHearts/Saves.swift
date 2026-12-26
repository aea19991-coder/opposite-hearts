import Foundation

/// Сохранения. Каждый ключ игры лежит отдельным файлом: oh22_auto.json, oh22_s1.json и так далее.
/// Новый файл сначала записывается целиком и только потом встаёт на место старого, а старый остаётся рядом с окончанием .bak.
/// Поэтому севшая посреди записи батарея прохождение не испортит. Обновление приложения эти файлы не трогает, в копию iCloud они попадают.
final class Saves {
    private let dir: URL
    private let queue = DispatchQueue(label: "Saves", qos: .userInitiated)
    private var now: [String: String] = [:] // только главный поток
    private var todo: [String: String?] = [:] // только очередь queue
    private var bad = 0
    /// Записать не получается уже много раз подряд. Зовётся в главном потоке
    var trouble: ((String) -> Void)?

    init() {
        dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("saves", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        for name in (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] {
            guard let end = name.range(of: ".json") else { continue }
            let key = String(name[..<end.lowerBound])
            guard Self.good(key), now[key] == nil else { continue }
            now[key] = read(key + ".json") ?? read(key + ".json.bak")
        }
    }

    private static func good(_ key: String) -> Bool {
        key.range(of: "^oh22_[A-Za-z0-9_]{1,40}$", options: .regularExpression) != nil
    }

    private func read(_ name: String) -> String? {
        guard let d = try? Data(contentsOf: dir.appendingPathComponent(name)), !d.isEmpty,
              (try? JSONSerialization.jsonObject(with: d, options: .fragmentsAllowed)) != nil else { return nil }
        return String(data: d, encoding: .utf8)
    }

    /// Код, который кладёт сохранения в страницу до её запуска
    func script(resume: Bool) -> String {
        let d = (try? JSONSerialization.data(withJSONObject: now)) ?? Data("{}".utf8)
        return "window.OHDATA=\(String(decoding: d, as: UTF8.self));window.OHMORE=\(resume ? "{resume:1}" : "{}");"
    }

    /// text == nil убирает ключ. Запись идёт в стороне от игры; если ключ меняется часто, пишется последнее
    func put(_ key: String, _ text: String?) {
        guard Self.good(key) else { return }
        now[key] = text
        queue.async {
            self.todo.updateValue(text, forKey: key)
            self.queue.async { self.work() }
        }
    }

    private func work() {
        for (key, text) in todo {
            do {
                try write(key + ".json", text)
                todo.removeValue(forKey: key)
                bad = 0
            } catch {
                bad += 1
                if bad == 20 {
                    let say = error.localizedDescription
                    DispatchQueue.main.async { self.trouble?(say) }
                }
                queue.asyncAfter(deadline: .now() + min(2, 0.1 * Double(bad))) { self.work() }
                return
            }
        }
    }

    private func write(_ name: String, _ text: String?) throws {
        let file = dir.appendingPathComponent(name).path, tmp = file + ".tmp", bak = file + ".bak"
        guard let text = text else {
            unlink(file)
            unlink(bak)
            return
        }
        try Data(text.utf8).write(to: URL(fileURLWithPath: tmp), options: .completeFileProtectionUntilFirstUserAuthentication)
        let h = try FileHandle(forWritingTo: URL(fileURLWithPath: tmp))
        try h.synchronize()
        try h.close()
        if access(file, F_OK) == 0 { rename(file, bak) }
        if rename(tmp, file) != 0 { throw POSIXError(POSIXErrorCode(rawValue: errno) ?? .EIO) }
    }

    /// Дописать всё, что ещё в очереди, и сообщить
    func flush(_ done: @escaping () -> Void) {
        queue.async {
            self.work()
            DispatchQueue.main.async(execute: done)
        }
    }
}
