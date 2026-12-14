// Ferramenta de build: desenha o widget nos quatro tamanhos em PNG, com os dados de exemplo
// ou com um widget.json passado como primeiro argumento. Uso: preview <saida> [widget.json]

import SwiftUI
import AppKit

@main
struct PreviewTool {
    @MainActor
    static func main() {
        let args = CommandLine.arguments
        let out = args.count > 1 ? args[1] : "previews"
        var snap = WSnapshot.sample
        if args.count > 2, let d = try? Data(contentsOf: URL(fileURLWithPath: args[2])),
           let s = try? JSONDecoder().decode(WSnapshot.self, from: d) {
            snap = s
        }
        try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
        // Tamanhos aproximados dos widgets do macOS, em pontos.
        let sizes: [(String, WSize, CGSize)] = [
            ("pequeno", .small, CGSize(width: 170, height: 170)),
            ("medio", .medium, CGSize(width: 364, height: 170)),
            ("grande", .large, CGSize(width: 364, height: 382)),
            ("extragrande", .extraLarge, CGSize(width: 772, height: 382))
        ]
        for (name, size, dim) in sizes {
            let view = PainelView(snap: snap, size: size)
                .frame(width: dim.width, height: dim.height)
                .background(Retro.window)
                .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                .padding(20)
                .background(Color(hex: "#3B4A48"))
            let r = ImageRenderer(content: view)
            r.scale = 2
            if let img = r.nsImage, let tiff = img.tiffRepresentation,
               let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) {
                try? png.write(to: URL(fileURLWithPath: "\(out)/widget-\(name).png"))
                print("ok \(name)")
            } else {
                print("FAIL \(name)")
            }
        }
        print("fonte registrada: \(Retro.registered)")
    }
}
