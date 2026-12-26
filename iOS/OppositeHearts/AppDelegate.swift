import UIKit

/// OPPOSITE HEARTS для iPhone и iPad. Приложение показывает общую для всех платформ страницу игры и даёт ей то, чего нет у обычной страницы:
/// сохранения в файлах, полный экран, «Поделиться». Разговор страницы с приложением описан в Shared/source/apps.js.
/// Игра целиком лежит внутри приложения, в сеть оно не обращается.
@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        UISceneConfiguration(name: "Game", sessionRole: session.role)
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    private static let playing = "com.oppositehearts.game.playing"
    var window: UIWindow?
    private var game: GameViewController? { window?.rootViewController as? GameViewController }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        // iOS убрала игру из памяти, пока она была свёрнута: возвращаемся на ту же реплику, а не в меню
        let resume = session.stateRestorationActivity?.activityType == Self.playing
        let w = UIWindow(windowScene: scene)
        w.backgroundColor = UIColor(named: "Night")
        w.tintColor = UIColor(red: 1, green: 0.70, blue: 0.36, alpha: 1)
        w.overrideUserInterfaceStyle = .dark
        w.rootViewController = GameViewController(resume: resume)
        window = w
        w.makeKeyAndVisible()
    }

    func stateRestorationActivity(for scene: UIScene) -> NSUserActivity? {
        game?.playing == true ? NSUserActivity(activityType: Self.playing) : nil
    }

    func sceneDidEnterBackground(_ scene: UIScene) { game?.sleep(true) }

    func sceneDidBecomeActive(_ scene: UIScene) { game?.sleep(false) }
}
