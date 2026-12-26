import WebKit

/// Отдаёт странице файлы из папки game внутри приложения, как есть. Адрес oh://game/ существует только внутри игры
final class GameFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "oh"
    static let start = URL(string: "oh://game/index.html")!
    private let root = Bundle.main.bundleURL.appendingPathComponent("game", isDirectory: true).standardizedFileURL
    private let disk = DispatchQueue(label: "GameFiles", qos: .userInitiated, attributes: .concurrent)
    private var live = Set<ObjectIdentifier>() // только главный поток

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task as AnyObject)
        live.insert(id)
        guard let url = task.request.url else { return finish(task, id, nil, nil) }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        disk.async {
            let data = file.path.hasPrefix(self.root.path + "/") ? try? Data(contentsOf: file, options: .mappedIfSafe) : nil
            DispatchQueue.main.async { self.finish(task, id, url, data) }
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        live.remove(ObjectIdentifier(task as AnyObject))
    }

    private func finish(_ task: WKURLSchemeTask, _ id: ObjectIdentifier, _ url: URL?, _ data: Data?) {
        guard live.remove(id) != nil else { return } // страница уже передумала
        guard let url = url, let data = data,
              let answer = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": Self.type(url.pathExtension), "Content-Length": String(data.count), "Cache-Control": "no-store"])
        else { return task.didFailWithError(URLError(.fileDoesNotExist)) }
        task.didReceive(answer)
        task.didReceive(data)
        task.didFinish()
    }

    private static func type(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "png": return "image/png"
        case "webp": return "image/webp"
        default: return "image/jpeg"
        }
    }
}
