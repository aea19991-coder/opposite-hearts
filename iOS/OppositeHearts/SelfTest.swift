#if DEBUG
import WebKit

/// Проверки, только в отладочной сборке. Симулятору передают папку на компьютере: в ней лежат сценарии *.js и сюда же пишется журнал log.txt.
/// SIMCTL_CHILD_OH_TESTS=/путь xcrun simctl launch booted com.oppositehearts.game
@MainActor enum SelfTest {
    private static var log: SelfTestLog?

    static func run(in web: WKWebView) {
        guard log == nil, let path = ProcessInfo.processInfo.environment["OH_TESTS"] else { return }
        let dir = URL(fileURLWithPath: path, isDirectory: true)
        let l = SelfTestLog(dir.appendingPathComponent("log.txt"))
        log = l
        web.configuration.userContentController.add(l, name: "ohlog")
        var code = "['log','warn','error'].forEach(k=>{const w=console[k];console[k]=(...a)=>{w.apply(console,a);webkit.messageHandlers.ohlog.postMessage(k+' '+a.map(x=>x&&x.stack||(typeof x==='object'?JSON.stringify(x):String(x))).join(' '))}});addEventListener('error',e=>console.error('PAGE',e.message,e.lineno));addEventListener('unhandledrejection',e=>console.error('PROMISE',e.reason&&e.reason.message||e.reason));\n"
        for f in ((try? FileManager.default.contentsOfDirectory(atPath: path)) ?? []).filter({ $0.hasSuffix(".js") }).sorted() {
            code += (try? String(contentsOf: dir.appendingPathComponent(f), encoding: .utf8)) ?? ""
            code += "\n"
        }
        web.evaluateJavaScript(code + ";0") { _, error in if let e = error { l.write("start \(e)") } }
    }
}

final class SelfTestLog: NSObject, WKScriptMessageHandler {
    private let url: URL

    init(_ url: URL) {
        self.url = url
        if !FileManager.default.fileExists(atPath: url.path) { FileManager.default.createFile(atPath: url.path, contents: nil) }
    }

    func write(_ line: String) {
        guard let h = try? FileHandle(forWritingTo: url) else { return }
        h.seekToEndOfFile()
        h.write(Data((line + "\n").utf8))
        try? h.close()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) { write("\(message.body)") }
}
#endif
