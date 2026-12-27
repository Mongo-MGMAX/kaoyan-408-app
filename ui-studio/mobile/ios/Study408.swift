import SwiftUI
import WebKit

@main
struct Study408App: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(uiColor: .systemBackground).ignoresSafeArea()
                if let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") {
                    LocalStudyView(entry: entry)
                } else {
                    VStack(spacing: 10) {
                        Image(systemName: "book.closed")
                            .font(.largeTitle)
                        Text("未找到离线题库")
                        Text("请重新安装包含 Web 资源的完整应用。")
                            .font(.footnote)
                    }.padding()
                }
            }
        }
    }
}

struct LocalStudyView: UIViewRepresentable {
    let entry: URL

    func makeCoordinator() -> Coordinator {
        Coordinator(entry: entry)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.open(in: view)
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate {
        private let entry: URL

        init(entry: URL) {
            self.entry = entry
        }

        func open(in webView: WKWebView) {
            webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let target = navigationAction.request.url,
                  target.isFileURL,
                  target.standardizedFileURL.path == entry.standardizedFileURL.path else {
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            open(in: webView)
        }
    }
}
