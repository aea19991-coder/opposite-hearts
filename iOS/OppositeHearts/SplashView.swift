import UIKit

/// Экран запуска: рисунок меню и название стоят там же, где в самом меню, поэтому оно продолжает заставку без скачка
final class SplashView: UIView {
    private let picture = UIImageView()
    private let logo = UIImageView(image: UIImage(named: "Logo"))
    private var tall: Bool?

    override init(frame: CGRect) {
        super.init(frame: frame)
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        backgroundColor = UIColor(named: "Night")
        clipsToBounds = true
        picture.contentMode = .scaleAspectFill
        addSubview(picture)
        addSubview(logo)
    }

    required init?(coder: NSCoder) { nil }

    override func layoutSubviews() {
        super.layoutSubviews()
        let w = bounds.width, h = bounds.height, tall = h > w
        if tall != self.tall {
            self.tall = tall
            picture.image = UIImage(contentsOfFile: Bundle.main.bundlePath + "/game/art/" + (tall ? "s_menu_tall.jpg" : "s_menu.jpg"))
        }
        picture.frame = bounds
        // Те же размеры, что у #logo в shell.html. Поля рисунка с названием по 80 точек, само название 1520 из 1680
        let size = tall ? min(w * 0.86, 560) : h < 480 ? min(w * 0.56, h * 0.8) : min(820, w * 0.8, h * 0.76)
        let k = size / 1520, top = max(h * 0.036, safeAreaInsets.top) + (tall ? h * 0.01 : 0) - 80 * k
        logo.frame = CGRect(x: (w - 1680 * k) / 2, y: top, width: 1680 * k, height: 880 * k)
    }

    override func safeAreaInsetsDidChange() {
        super.safeAreaInsetsDidChange()
        setNeedsLayout()
    }

    func leave() {
        isUserInteractionEnabled = false
        UIView.animate(withDuration: 0.26, animations: { self.alpha = 0 }, completion: { _ in self.removeFromSuperview() })
    }
}
