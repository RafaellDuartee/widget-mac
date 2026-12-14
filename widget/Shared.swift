// Painel de Projetos: modelo e telas do widget da mesa (WidgetKit).
// Este arquivo e compartilhado entre o widget e a ferramenta de previa usada no build.

import SwiftUI
import CoreText
import Foundation

// MARK: - Dados

struct WCategory: Decodable {
    let id: String
    let name: String
    let color: String
}

struct WCard: Decodable {
    let text: String
    let status: String
}

struct WProject: Decodable {
    let name: String
    let cards: [WCard]
}

struct WSnapshot: Decodable {
    let date: String
    let updatedAt: String?
    let accent: String
    let accentText: String
    let categories: [WCategory]
    let projects: [WProject]

    func category(_ id: String) -> WCategory? { categories.first { $0.id == id } }

    var openCount: Int { projects.reduce(0) { $0 + $1.cards.count } }

    static let sample = WSnapshot(
        date: "2026-12-14",
        updatedAt: nil,
        accent: "#0078D7",
        accentText: "#FFFFFF",
        categories: [
            WCategory(id: "andamento", name: "Em andamento", color: "#0078D7"),
            WCategory(id: "bloqueado", name: "Bloqueado", color: "#E81123"),
            WCategory(id: "aguardando", name: "Aguardando", color: "#D98200"),
            WCategory(id: "estagiario", name: "Com o estagiário", color: "#0B8F86")
        ],
        projects: [
            WProject(name: "PhData", cards: [WCard(text: "Dashboard WEBZ Membership v2.", status: "bloqueado")]),
            WProject(name: "Axonify", cards: [
                WCard(text: "TICKET DATA-2790", status: "aguardando"),
                WCard(text: "Learning about Checkpoints!", status: "aguardando"),
                WCard(text: "Agendar Call Blitz p/ DATA-2790 em Jan/27", status: "aguardando")
            ]),
            WProject(name: "Qubika", cards: []),
            WProject(name: "Sparklight", cards: [WCard(text: "Portal Kentik Dashboard", status: "estagiario")])
        ]
    )
}

enum SnapshotStore {
    // O app grava o retrato em ~/Library/Application Support/Painel de Projetos/widget.json.
    // Dentro da sandbox o widget chega la pela excecao de leitura das entitlements.
    // Se existir, a copia dentro da propria pasta do widget tambem vale. Ganha a mais nova.
    static func candidates() -> [URL] {
        var list: [URL] = []
        list.append(URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("widget.json"))
        if let pw = getpwuid(getuid()), let dir = pw.pointee.pw_dir {
            let home = String(cString: dir)
            list.append(URL(fileURLWithPath: home)
                .appendingPathComponent("Library/Application Support/Painel de Projetos/widget.json"))
        }
        return list
    }

    static func load() -> WSnapshot? {
        var best: (WSnapshot, String)? = nil
        for url in candidates() {
            guard let data = try? Data(contentsOf: url),
                  let snap = try? JSONDecoder().decode(WSnapshot.self, from: data) else { continue }
            let stamp = snap.updatedAt ?? ""
            if best == nil || stamp > best!.1 { best = (snap, stamp) }
        }
        return best?.0
    }
}

// MARK: - Estilo (design system Retro OS)

enum Retro {
    static let ink = Color(hex: "#1A1A1A")
    static let muted = Color(hex: "#4A4A4A")
    static let window = Color(hex: "#F0F0F0")
    static let content = Color(hex: "#FFFFFF")
    static let header = Color(hex: "#E4E4E4")
    static let card = Color(hex: "#F6F6F6")
    static let dashed = Color(hex: "#8A8A8A")
    static let unknown = Color(hex: "#6B7280")
    static let fontName = "ShareTechMono-Regular"

    static func font(_ size: CGFloat) -> Font { Font.custom(fontName, size: size) }

    // Registra a fonte embutida no pacote do widget (uma vez por processo).
    static let registered: Bool = {
        let bundles = [Bundle.main] + Bundle.allBundles
        for b in bundles {
            if let url = b.url(forResource: "ShareTechMono-Regular", withExtension: "ttf") {
                CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
                return true
            }
        }
        if let path = ProcessInfo.processInfo.environment["PAINEL_FONT"] {
            CTFontManagerRegisterFontsForURL(URL(fileURLWithPath: path) as CFURL, .process, nil)
            return true
        }
        return false
    }()
}

extension Color {
    init(hex: String) {
        var s = hex.trimmingCharacters(in: .whitespaces)
        if s.hasPrefix("#") { s.removeFirst() }
        let v = UInt64(s, radix: 16) ?? 0x6B7280
        self.init(.sRGB,
                  red: Double((v >> 16) & 0xFF) / 255,
                  green: Double((v >> 8) & 0xFF) / 255,
                  blue: Double(v & 0xFF) / 255,
                  opacity: 1)
    }
}

enum WSize { case small, medium, large, extraLarge }

struct Layout {
    let maxColumns: Int
    let maxCards: Int
    let textSize: CGFloat
    let lines: Int
    let showChipName: Bool

    static func of(_ s: WSize) -> Layout {
        switch s {
        case .small: return Layout(maxColumns: 0, maxCards: 0, textSize: 11, lines: 1, showChipName: false)
        case .medium: return Layout(maxColumns: 4, maxCards: 2, textSize: 10, lines: 2, showChipName: false)
        case .large: return Layout(maxColumns: 4, maxCards: 5, textSize: 11, lines: 3, showChipName: true)
        case .extraLarge: return Layout(maxColumns: 6, maxCards: 5, textSize: 12, lines: 3, showChipName: true)
        }
    }
}

func dateLabel(_ key: String) -> String {
    let parts = key.split(separator: "-").compactMap { Int($0) }
    guard parts.count == 3 else { return key }
    var comps = DateComponents()
    comps.year = parts[0]; comps.month = parts[1]; comps.day = parts[2]
    guard let d = Calendar(identifier: .gregorian).date(from: comps) else { return key }
    let wd = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][Calendar(identifier: .gregorian).component(.weekday, from: d) - 1]
    let mo = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][parts[1] - 1]
    return "\(wd), \(parts[2]) \(mo)"
}

// MARK: - Paleta
// Cor cheia (normal) ou vibrante: quando o widget da mesa esta fora de foco, o macOS tira as cores
// e transforma claridade em opacidade. Nesse modo tudo vira contorno e texto claros sobre transparente.

struct Palette {
    let vibrant: Bool
    let accent: Color
    let accentText: Color

    var ink: Color { vibrant ? .white : Retro.ink }
    var text: Color { vibrant ? .white : Retro.ink }
    var muted: Color { vibrant ? Color.white.opacity(0.7) : Retro.muted }
    var dashed: Color { vibrant ? Color.white.opacity(0.55) : Retro.dashed }
    var window: Color { vibrant ? Color.white.opacity(0.06) : Retro.window }
    var header: Color { vibrant ? Color.white.opacity(0.16) : Retro.header }
    var card: Color { vibrant ? Color.white.opacity(0.08) : Retro.card }
    var titleFill: Color { vibrant ? Color.white.opacity(0.2) : accent }
    var titleText: Color { vibrant ? .white : accentText }
    var shadow: Color { vibrant ? .clear : Color.black.opacity(0.3) }

    func chip(_ hex: String?) -> Color {
        if vibrant { return .white }
        return hex.map { Color(hex: $0) } ?? Retro.unknown
    }

    static func of(_ snap: WSnapshot?, vibrant: Bool) -> Palette {
        Palette(vibrant: vibrant,
                accent: Color(hex: snap?.accent ?? "#0078D7"),
                accentText: Color(hex: snap?.accentText ?? "#FFFFFF"))
    }
}

// MARK: - Telas

struct TitleBar: View {
    let snap: WSnapshot
    let compact: Bool
    let pal: Palette

    var body: some View {
        HStack(spacing: 8) {
            Text("PROJETOS")
                .font(Retro.font(compact ? 12 : 13))
                .tracking(compact ? 1.2 : 1.8)
            Spacer(minLength: 4)
            Text(compact ? "\(snap.openCount)" : dateLabel(snap.date))
                .font(Retro.font(11))
        }
        .foregroundColor(pal.titleText)
        .padding(.horizontal, 10)
        .frame(height: compact ? 24 : 26)
        .background(pal.titleFill)
        .overlay(Rectangle().fill(pal.ink).frame(height: 2), alignment: .bottom)
    }
}

struct ChipSquare: View {
    let color: Color
    let pal: Palette
    var size: CGFloat = 7
    var body: some View {
        Rectangle().fill(color).frame(width: size, height: size)
            .overlay(Rectangle().stroke(pal.vibrant ? Color.clear : Retro.ink, lineWidth: 0.5))
    }
}

struct CardView: View {
    let card: WCard
    let snap: WSnapshot
    let layout: Layout
    let pal: Palette

    var body: some View {
        let cat = snap.category(card.status)
        let color = pal.chip(cat?.color)
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .top, spacing: 5) {
                if !layout.showChipName {
                    ChipSquare(color: color, pal: pal).padding(.top, 3)
                }
                Text(card.text)
                    .font(Retro.font(layout.textSize))
                    .foregroundColor(pal.text)
                    .lineLimit(layout.lines)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if layout.showChipName {
                HStack(spacing: 4) {
                    ChipSquare(color: color, pal: pal)
                    Text((cat?.name ?? String(card.status.replacingOccurrences(of: "raw:", with: ""))).uppercased())
                        .font(Retro.font(8.5))
                        .tracking(0.4)
                        .foregroundColor(pal.text)
                        .lineLimit(1)
                }
            }
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 5)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(pal.card)
        .overlay(Rectangle().stroke(pal.ink, lineWidth: 1.5))
    }
}

struct ColumnView: View {
    let project: WProject
    let snap: WSnapshot
    let layout: Layout
    let pal: Palette

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(project.name.uppercased())
                .font(Retro.font(layout.textSize))
                .tracking(1)
                .foregroundColor(pal.text)
                .lineLimit(1)
                .padding(.horizontal, 6)
                .frame(maxWidth: .infinity, minHeight: 20, alignment: .leading)
                .background(pal.header)
                .overlay(Rectangle().stroke(pal.ink, lineWidth: 1.5))
            if project.cards.isEmpty {
                Text("SEM NOVIDADES")
                    .font(Retro.font(8.5))
                    .tracking(0.6)
                    .foregroundColor(pal.muted)
                    .padding(5)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .overlay(Rectangle().stroke(pal.dashed, style: StrokeStyle(lineWidth: 1, dash: [3, 2])))
            }
            ForEach(Array(project.cards.prefix(layout.maxCards).enumerated()), id: \.offset) { _, c in
                CardView(card: c, snap: snap, layout: layout, pal: pal)
            }
            if project.cards.count > layout.maxCards {
                Text("+\(project.cards.count - layout.maxCards) mais")
                    .font(Retro.font(9))
                    .foregroundColor(pal.muted)
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
}

// Pequeno: um projeto por linha, com um quadradinho por tarefa na cor da categoria.
struct SmallBody: View {
    let snap: WSnapshot
    let pal: Palette

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            ForEach(Array(snap.projects.prefix(5).enumerated()), id: \.offset) { _, p in
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 4) {
                        Text(p.name.uppercased())
                            .font(Retro.font(10.5))
                            .tracking(0.8)
                            .foregroundColor(pal.text)
                            .lineLimit(1)
                        Spacer(minLength: 2)
                        Text("\(p.cards.count)")
                            .font(Retro.font(10.5))
                            .foregroundColor(pal.muted)
                    }
                    HStack(spacing: 3) {
                        if p.cards.isEmpty {
                            Rectangle().stroke(pal.dashed, style: StrokeStyle(lineWidth: 1, dash: [2, 2]))
                                .frame(width: 9, height: 9)
                        }
                        ForEach(Array(p.cards.prefix(10).enumerated()), id: \.offset) { _, c in
                            ChipSquare(color: pal.chip(snap.category(c.status)?.color), pal: pal, size: 9)
                        }
                    }
                }
            }
            if snap.projects.count > 5 {
                Text("+\(snap.projects.count - 5) projetos")
                    .font(Retro.font(9))
                    .foregroundColor(pal.muted)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct EmptyBody: View {
    let pal: Palette
    var body: some View {
        Text("Abra o Painel de Projetos uma vez para mostrar seus projetos aqui.")
            .font(Retro.font(11))
            .foregroundColor(pal.muted)
            .multilineTextAlignment(.leading)
            .padding(12)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// Janela quadrada do Retro OS desenhada dentro do bloco do widget. O bloco do macOS fica
// transparente e a margem impede que os cantos arredondados do sistema cortem a janela.
struct PainelView: View {
    let snap: WSnapshot?
    let size: WSize
    let vibrant: Bool

    static let inset: CGFloat = 9
    static let shadowOffset: CGFloat = 4

    init(snap: WSnapshot?, size: WSize, vibrant: Bool = false) {
        _ = Retro.registered
        self.snap = snap
        self.size = size
        self.vibrant = vibrant
    }

    var body: some View {
        let pal = Palette.of(snap, vibrant: vibrant)
        let window = VStack(spacing: 0) {
            if let snap = snap {
                TitleBar(snap: snap, compact: size == .small, pal: pal)
                if size == .small {
                    SmallBody(snap: snap, pal: pal)
                } else {
                    let layout = Layout.of(size)
                    let shown = Array(snap.projects.prefix(layout.maxColumns))
                    HStack(alignment: .top, spacing: 6) {
                        ForEach(Array(shown.enumerated()), id: \.offset) { _, p in
                            ColumnView(project: p, snap: snap, layout: layout, pal: pal)
                        }
                    }
                    .padding(7)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    if snap.projects.count > layout.maxColumns {
                        Text("+\(snap.projects.count - layout.maxColumns) projetos no app")
                            .font(Retro.font(9))
                            .foregroundColor(pal.muted)
                            .padding(.bottom, 5)
                    }
                }
            } else {
                EmptyBody(pal: pal)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pal.window)
        .overlay(Rectangle().stroke(pal.ink, lineWidth: 2))
        .background(Rectangle().fill(pal.shadow).offset(x: Self.shadowOffset, y: Self.shadowOffset))

        return window
            .padding(.top, Self.inset)
            .padding(.leading, Self.inset)
            .padding(.trailing, Self.inset + Self.shadowOffset)
            .padding(.bottom, Self.inset + Self.shadowOffset)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
