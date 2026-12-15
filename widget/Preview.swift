// Ferramenta de build: desenha o widget nos quatro tamanhos em PNG, com dados de demonstracao
// ou com um widget.json passado como primeiro argumento. Uso: preview <saida> [widget.json]

import SwiftUI
import AppKit

@main
struct PreviewTool {
    // Parecido com o uso real: destaque grafite, categoria propria e desconhecida, textos longos
    // e mais projetos e cards do que cabem.
    static let demo = WSnapshot(
        date: "2026-12-15",
        updatedAt: nil,
        accent: "#333333",
        accentText: "#FFFFFF",
        categories: WSnapshot.sample.categories + [WCategory(id: "prioridade", name: "!PRIORIDADE!", color: "#E81123")],
        projects: [
            WProject(name: "PhData", cards: [WCard(text: "Dashboard WEBZ Membership v2.", status: "prioridade")]),
            WProject(name: "Axonify", cards: [
                WCard(text: "TICKET DATA-2790", status: "aguardando"),
                WCard(text: "Learning about Checkpoints!", status: "andamento"),
                WCard(text: "Agendar Call Blitz p/ DATA-2790 em Jan/27", status: "bloqueado"),
                WCard(text: "Revisar o pipeline de ingestão com o time de dados e documentar cada etapa no portal interno", status: "aguardando"),
                WCard(text: "Validar métricas", status: "raw:em revisão"),
                WCard(text: "Enviar resumo", status: "andamento")
            ]),
            WProject(name: "Qubika", cards: []),
            WProject(name: "Sparklight", cards: [
                WCard(text: "Portal Kentik Dashboard", status: "estagiario"),
                WCard(text: "Ajustar alertas", status: "andamento")
            ]),
            WProject(name: "Interno", cards: [WCard(text: "Organizar documentação", status: "andamento")])
        ]
    )

    @MainActor
    static func main() {
        let args = CommandLine.arguments
        let out = args.count > 1 ? args[1] : "previews"
        var snap = demo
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
        for vibrant in [false, true] {
            for (name, size, dim) in sizes {
                // O fundo do widget, que no Mac vem do containerBackground. No modo vibrante,
                // um verde escuro faz o papel da mesa atras dele.
                let view = PainelView(snap: snap, size: size, vibrant: vibrant)
                    .frame(width: dim.width, height: dim.height)
                    .background(Palette.of(snap, vibrant: vibrant).background)
                    .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                    .padding(20)
                    .background(Color(hex: vibrant ? "#4A5E5A" : "#3B4A48"))
                let r = ImageRenderer(content: view)
                r.scale = 2
                let file = "\(out)/widget-\(name)\(vibrant ? "-vibrante" : "").png"
                if let img = r.nsImage, let tiff = img.tiffRepresentation,
                   let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) {
                    try? png.write(to: URL(fileURLWithPath: file))
                    print("ok \(file)")
                } else {
                    print("FAIL \(file)")
                }
            }
        }
        print("fonte registrada: \(Retro.registered)")
    }
}
