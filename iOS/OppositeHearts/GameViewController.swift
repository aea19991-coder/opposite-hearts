import UIKit
import WebKit

/// Просьба к системе не усыплять свёрнутую игру, пока дописываются сохранения
@MainActor private final class Awake {
    private var id = UIBackgroundTaskIdentifier.invalid

    init() { id = UIApplication.shared.beginBackgroundTask { [weak self] in self?.end() } }

    func end() {
        guard id != .invalid else { return }
        UIApplication.shared.endBackgroundTask(id)
        id = .invalid
    }
}

final class GameViewController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, UIScrollViewDelegate {
    /// Идёт история, а не открыто меню
    private(set) var playing = false
    private let saves = Saves()
    private let files = GameFiles()
    private var web: WKWebView!
    private var splash: SplashView?
    private var resume: Bool
    private var fell = false // движок закрыт, пока игра была свёрнута
    private var falls: [Date] = []

    init(resume: Bool) {
        self.resume = resume
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { nil }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Night")
        saves.trouble = { [weak self] in self?.alert("Игра не может записать сохранение. Проверьте, есть ли на устройстве свободное место.\n\n\($0)") }

        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(files, forURLScheme: GameFiles.scheme)
        c.userContentController.add(self, name: "oh")
        c.mediaTypesRequiringUserActionForPlayback = [] // музыка начинается сразу, без первого касания
        c.allowsInlineMediaPlayback = true
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        web.allowsLinkPreview = false
        let s = web.scrollView // вся прокрутка внутри страницы, сама она стоит на месте
        s.backgroundColor = view.backgroundColor
        s.contentInsetAdjustmentBehavior = .never
        s.isScrollEnabled = false
        s.bounces = false
        s.delegate = self
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        view.addSubview(web)
        NotificationCenter.default.addObserver(forName: UIResponder.keyboardDidHideNotification, object: nil, queue: .main) { [weak self] _ in self?.web.scrollView.contentOffset = .zero }
        open()
    }

    private func open() {
        if splash == nil {
            let v = SplashView(frame: view.bounds)
            view.addSubview(v)
            splash = v
        }
        let c = web.configuration.userContentController
        c.removeAllUserScripts()
        c.addUserScript(WKUserScript(source: saves.script(resume: resume), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web.load(URLRequest(url: GameFiles.start))
        DispatchQueue.main.asyncAfter(deadline: .now() + 25) { [weak self] in self?.showGame() }
    }

    private func showGame() {
        splash?.leave()
        splash = nil
    }

    private func js(_ code: String) {
        web.evaluateJavaScript("try{\(code)}catch(e){}", completionHandler: nil)
    }

    // MARK: - Команды страницы

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let text = message.body as? String else { return }
        let p = text.split(separator: "\n", maxSplits: 2, omittingEmptySubsequences: false).map(String.init)
        let on = p.count > 1 && p[1] == "1"
        switch p[0] {
        case "put": if p.count == 3 { saves.put(p[1], p[2]) }
        case "del": if p.count > 1 { saves.put(p[1], nil) }
        case "ready":
            resume = false
            if UIApplication.shared.applicationState == .background { js("OHPAUSE(1)") }
            showGame()
        case "play": playing = on
        case "awake": UIApplication.shared.isIdleTimerDisabled = on
        case "file", "share": if p.count == 3 { share(p[1], p[2]) }
        default: break // sound, full, window и quit нужны другим системам
        }
    }

    /// Файл с прохождением: «Сохранить в Файлы», AirDrop, почта, мессенджер
    private func share(_ name: String, _ text: String) {
        let safe = name.replacingOccurrences(of: "[^A-Za-z0-9_.-]", with: "_", options: .regularExpression)
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
        do { try Data(text.utf8).write(to: url) } catch { return said(false, safe) }
        let v = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        v.popoverPresentationController?.sourceView = view // на iPad окно должно от чего-то отходить
        v.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        v.popoverPresentationController?.permittedArrowDirections = []
        v.completionWithItemsHandler = { [weak self] kind, done, _, error in
            if error != nil { self?.said(false, safe) } else if done, kind?.rawValue.contains("SaveToFiles") == true { self?.said(true, safe) }
        }
        present(v, animated: true)
    }

    private func said(_ ok: Bool, _ name: String) { js("OHFILE(\(ok ? 1 : 0),'\(name)')") }

    // MARK: - Сон, пробуждение, сбои

    func sleep(_ on: Bool) {
        guard isViewLoaded else { return }
        if on {
            js("OHPAUSE(1)")
            let awake = Awake()
            saves.flush { awake.end() }
        } else if fell {
            fell = false
            open()
        } else {
            js("OHPAUSE(0)")
        }
    }

    /// Устройству не хватило памяти, и система закрыла движок: открываем игру заново на той же реплике
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        falls = falls.filter { $0.timeIntervalSinceNow > -60 } + [Date()]
        resume = playing
        if UIApplication.shared.applicationState == .background {
            fell = true
        } else if falls.count > 3 {
            alert("Устройству не хватает памяти, и система несколько раз подряд закрыла игру. Прохождение сохранено. Закройте другие приложения и нажмите «Продолжить».") { [weak self] in
                self?.falls = []
                self?.open()
            }
        } else {
            open()
        }
    }

    /// Из игры никуда не уйти: открываются только её собственные файлы
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        action.request.url?.scheme == GameFiles.scheme ? .allow : .cancel
    }

    #if DEBUG
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { SelfTest.run(in: webView) }
    #endif

    /// Рисунки увеличивает сама игра, вся страница щипком не растягивается
    func scrollViewWillBeginZooming(_ scrollView: UIScrollView, with view: UIView?) {
        scrollView.pinchGestureRecognizer?.isEnabled = false
    }

    private func alert(_ text: String, then: (() -> Void)? = nil) {
        let a = UIAlertController(title: "OPPOSITE HEARTS", message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Продолжить", style: .default) { _ in then?() })
        present(a, animated: true)
    }
}
