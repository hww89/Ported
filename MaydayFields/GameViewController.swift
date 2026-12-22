import UIKit
import WebKit
import Photos
import CoreHaptics

final class GameViewController: UIViewController, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    private var web: WKWebView!
    private var haptics: CHHapticEngine?

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    // Stops edge swipes from interrupting the stick and throttle.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { AppDelegate.orientations }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        if let url = Bundle.main.url(forResource: "bridge", withExtension: "js"),
           let source = try? String(contentsOf: url, encoding: .utf8) {
            config.userContentController.addUserScript(
                WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        config.userContentController.add(self, name: "native")

        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .black
        web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        view.addSubview(web)
        loadGame()

        if CHHapticEngine.capabilitiesForHardware().supportsHaptics {
            haptics = try? CHHapticEngine()
            haptics?.isAutoShutdownEnabled = true
        }

        NotificationCenter.default.addObserver(self, selector: #selector(pauseGame),
                                               name: UIApplication.willResignActiveNotification, object: nil)
    }

    private func loadGame() {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html"),
              let html = try? String(contentsOf: url, encoding: .utf8) else { return }
        // A fixed https origin keeps saves between launches and allows the motion sensors.
        web.loadHTMLString(html, baseURL: URL(string: "https://maydayfields.local/"))
    }

    @objc private func pauseGame() {
        web.evaluateJavaScript("window.onAndroidPause&&window.onAndroidPause()", completionHandler: nil)
    }

    // iOS can kill the web process under memory pressure; reload instead of a black screen.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loadGame()
    }

    func webView(_ webView: WKWebView,
                 requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.grant)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "haptic":
            if let pattern = body["pattern"] as? [NSNumber] { vibrate(pattern.map { $0.doubleValue / 1000 }) }
        case "photo":
            if let data = body["data"] as? String { savePhoto(data) }
        case "orient":
            if let mode = body["mode"] as? String { setOrientation(mode) }
        default:
            break
        }
    }

    // Pattern is [on, off, on, ...] in seconds, as in the web vibrate API.
    private func vibrate(_ pattern: [Double]) {
        guard let engine = haptics else { return }
        var events: [CHHapticEvent] = []
        var time = 0.0
        for (index, duration) in pattern.enumerated() {
            if index % 2 == 0 && duration > 0 {
                events.append(CHHapticEvent(
                    eventType: .hapticContinuous,
                    parameters: [CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.9),
                                 CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.4)],
                    relativeTime: time,
                    duration: duration))
            }
            time += duration
        }
        guard !events.isEmpty else { return }
        do {
            try engine.start()
            let player = try engine.makePlayer(with: CHHapticPattern(events: events, parameters: []))
            try player.start(atTime: CHHapticTimeImmediate)
        } catch {}
    }

    private func savePhoto(_ dataURL: String) {
        guard let comma = dataURL.firstIndex(of: ","),
              let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])) else { return }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { [weak self] status in
            guard status == .authorized || status == .limited else { self?.photoFailed(); return }
            PHPhotoLibrary.shared().performChanges({
                PHAssetCreationRequest.forAsset().addResource(with: .photo, data: data, options: nil)
            }, completionHandler: { ok, _ in
                if !ok { self?.photoFailed() }
            })
        }
    }

    private func photoFailed() {
        DispatchQueue.main.async {
            let alert = UIAlertController(title: "Could not save the photo",
                                          message: "Allow adding photos in Settings.",
                                          preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            self.present(alert, animated: true)
        }
    }

    private func setOrientation(_ mode: String) {
        UserDefaults.standard.set(mode, forKey: "orient")
        AppDelegate.orientations = AppDelegate.mask(for: mode)
        setNeedsUpdateOfSupportedInterfaceOrientations()
        view.window?.windowScene?.requestGeometryUpdate(
            .iOS(interfaceOrientations: AppDelegate.orientations))
    }
}
