#if DEBUG
import UIKit
import WebKit

/// Проверки, только в отладочной сборке. Симулятору передают папку на компьютере: в ней лежат сценарии *.js и сюда же пишется журнал log.txt.
/// SIMCTL_CHILD_OH_TESTS=/путь xcrun simctl launch booted com.oppositehearts.game
@MainActor enum SelfTest {
    private static var log: SelfTestLog?

    /// Вызывается при каждой загрузке страницы: после сбоя движка сценарии нужны снова
    static func run(in web: WKWebView) {
        guard let path = ProcessInfo.processInfo.environment["OH_TESTS"] else { return }
        let dir = URL(fileURLWithPath: path, isDirectory: true)
        let l = log ?? SelfTestLog(dir.appendingPathComponent("log.txt"))
        if log == nil {
            log = l
            web.configuration.userContentController.add(l, name: "ohlog")
        }
        var code = "['log','warn','error'].forEach(k=>{const w=console[k];console[k]=(...a)=>{w.apply(console,a);webkit.messageHandlers.ohlog.postMessage(k+' '+a.map(x=>x&&x.stack||(typeof x==='object'?JSON.stringify(x):String(x))).join(' '))}});addEventListener('error',e=>console.error('PAGE',e.message,e.lineno));addEventListener('unhandledrejection',e=>console.error('PROMISE',e.reason&&e.reason.message||e.reason));\n"
        for f in ((try? FileManager.default.contentsOfDirectory(atPath: path)) ?? []).filter({ $0.hasSuffix(".js") }).sorted() {
            code += (try? String(contentsOf: dir.appendingPathComponent(f), encoding: .utf8)) ?? ""
            code += "\n"
        }
        web.evaluateJavaScript(code + ";0") { _, error in if let e = error { l.write("error start \(e)") } }
    }
}

final class SelfTestLog: NSObject, WKScriptMessageHandler {
    private let url: URL

    init(_ url: URL) {
        self.url = url
        if !FileManager.default.fileExists(atPath: url.path) { FileManager.default.createFile(atPath: url.path, contents: nil) }
    }

    nonisolated func write(_ line: String) {
        guard let h = try? FileHandle(forWritingTo: url) else { return }
        h.seekToEndOfFile()
        h.write(Data((line + "\n").utf8))
        try? h.close()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let line = "\(message.body)"
        write(line)
        if line.hasPrefix("log ## TURN "), #available(iOS 16, *) { turn(wide: line.hasSuffix("wide"), message.webView?.window?.windowScene) }
        if line.hasPrefix("log ## SHOT "), let web = message.webView { tell(web, when: "shot_" + line.dropFirst(12)) }
        // Когда открыто системное окно, кнопки ищут в нём, а касания идут по точкам экрана: сотня надписей самой игры только замедляет поиск
        if line.hasPrefix("log ## ASKED ") || line.hasPrefix("log ## TAP ") { message.webView?.accessibilityElementsHidden = true }
    }

    /// Снимок экрана на медленном компьютере делается долго. Когда он готов, сценарий кладёт рядом файл shot_имя, и только тогда страница идёт дальше
    private func tell(_ web: WKWebView, when name: String) {
        let done = url.deletingLastPathComponent().appendingPathComponent(name).path
        Task { @MainActor [weak web] in
            for _ in 0..<1100 where !FileManager.default.fileExists(atPath: done) { try? await Task.sleep(nanoseconds: 200_000_000) }
            try? FileManager.default.removeItem(atPath: done)
            web?.evaluateJavaScript("window.__shot = '\(name)'", completionHandler: nil)
        }
    }

    /// Поворот корпуса симулятору недоступен, поэтому приложение поворачивает экран само
    @available(iOS 16, *) private func turn(wide: Bool, _ scene: UIWindowScene?) {
        scene?.requestGeometryUpdate(.iOS(interfaceOrientations: wide ? .landscapeRight : .portrait)) { [weak self] e in self?.write("log ## turn refused: \(e.localizedDescription)") }
    }
}
#endif
