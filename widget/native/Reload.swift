// Modulo nativo carregado dentro do processo principal do app (painel-widget.node).
// O macOS so aceita o pedido de recarga vindo do app dono do widget: um programa solto
// dentro de Contents/MacOS recebe ChronoCoreErrorDomain Code=10.

import WidgetKit
import Foundation

private let logQueue = DispatchQueue(label: "com.rafael.painelprojetos.widget-log")

private func appendLog(_ path: String, _ message: String) {
    logQueue.async {
        let line = ISO8601DateFormatter().string(from: Date()) + " " + message + "\n"
        guard let data = line.data(using: .utf8) else { return }
        if let handle = FileHandle(forWritingAtPath: path) {
            defer { try? handle.close() }
            _ = try? handle.seekToEnd()
            try? handle.write(contentsOf: data)
        } else {
            try? data.write(to: URL(fileURLWithPath: path))
        }
    }
}

@_cdecl("painel_widget_reload")
public func painelWidgetReload(_ logPath: UnsafePointer<CChar>) {
    let path = String(cString: logPath)
    WidgetCenter.shared.reloadAllTimelines()
    appendLog(path, "recarga pedida")
    // reloadAllTimelines nao devolve erro. Esta consulta usa a mesma conexao e mostra
    // se o macOS reconhece o app como dono do widget.
    WidgetCenter.shared.getCurrentConfigurations { result in
        switch result {
        case .success(let widgets):
            appendLog(path, "macOS respondeu: \(widgets.count) widget(s) na mesa")
        case .failure(let error):
            let e = error as NSError
            appendLog(path, "macOS recusou: \(e.domain) \(e.code)")
        }
    }
}
