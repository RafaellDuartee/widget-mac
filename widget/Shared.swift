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

// MARK: - Estilo "etiquetas" (secao 12 do design system)

enum Retro {
    static let ink = Color(hex: "#1A1A1A")
    static let muted = Color(hex: "#5A5A5A")
    static let background = Color(hex: "#E9E9E9")
    static let card = Color(hex: "#FFFFFF")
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
    let columnGap: CGFloat
    let paddingV: CGFloat
    let cardPadding: CGFloat
    let tagGap: CGFloat

    static let paddingH: CGFloat = 10
    static let stackGap: CGFloat = 5
    static let headerSize: CGFloat = 10
    static let moreSize: CGFloat = 9
    static let tagSize: CGFloat = 8
    static let tagPaddingV: CGFloat = 2

    static func of(_ s: WSize) -> Layout {
        switch s {
        case .small, .medium:
            return Layout(maxColumns: 4, maxCards: 2, textSize: 10, lines: 1,
                          columnGap: 7, paddingV: 8, cardPadding: 5, tagGap: 4)
        case .large:
            return Layout(maxColumns: 4, maxCards: 5, textSize: 10.5, lines: 4,
                          columnGap: 7, paddingV: 10, cardPadding: 7, tagGap: 5)
        case .extraLarge:
            return Layout(maxColumns: 6, maxCards: 5, textSize: 11.5, lines: 3,
                          columnGap: 10, paddingV: 10, cardPadding: 7, tagGap: 5)
        }
    }
}

func dateLabel(_ key: String) -> String {
    let parts = key.split(separator: "-").compactMap { Int($0) }
    guard parts.count == 3, (1...12).contains(parts[1]) else { return key }
    var comps = DateComponents()
    comps.year = parts[0]; comps.month = parts[1]; comps.day = parts[2]
    guard let d = Calendar(identifier: .gregorian).date(from: comps) else { return key }
    let wd = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][Calendar(identifier: .gregorian).component(.weekday, from: d) - 1]
    let mo = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][parts[1] - 1]
    return "\(wd), \(parts[2]) \(mo)"
}

// MARK: - Encaixe do texto
// A fonte e monoespacada, entao da para saber de antemao quantas letras cabem em cada linha.
// Com isso o texto quebra e termina sempre entre palavras, e cada coluna mostra so os cards que cabem.

struct FittedText {
    let text: String
    let size: CGFloat
    let lineCount: Int

    // A largura de cada letra e a altura natural da linha vem da Share Tech Mono.
    static let advance: CGFloat = 0.54
    static let naturalLine: CGFloat = 1.127
    static let lineHeight: CGFloat = 1.3
    static let minSize: CGFloat = 8.5

    // O sistema arredonda para cima a subida (0,885) e a descida (0,242) de cada linha.
    // Sem esse arredondamento a altura fica curta e a ultima linha some.
    private var line: CGFloat { ceil(size * 0.885) + ceil(size * 0.242) }
    var spacing: CGFloat { max(0, size * Self.lineHeight - line) }
    var height: CGFloat { ceil(CGFloat(lineCount) * line + CGFloat(lineCount - 1) * spacing) }

    init(_ raw: String, width: CGFloat, size base: CGFloat, maxLines: Int) {
        let words = raw.split(whereSeparator: { $0.isWhitespace }).map(String.init)
        // Se a maior palavra nao cabe na linha, a fonte diminui um pouco.
        let longest = CGFloat(words.map(\.count).max() ?? 1)
        let size = min(base, max(Self.minSize, width / (longest * Self.advance)))
        let perLine = max(1, Int(width / (size * Self.advance) + 0.001))

        var lines: [String] = []
        var cut = false
        for word in words {
            // Palavra maior que a linha, mesmo na fonte minima: so aqui ela e cortada.
            let w = word.count > perLine ? String(word.prefix(max(1, perLine - 1))) + "…" : word
            if let last = lines.last, last.count + 1 + w.count <= perLine {
                lines[lines.count - 1] = last + " " + w
            } else if lines.count < maxLines {
                lines.append(w)
            } else {
                cut = true
                break
            }
        }
        if cut, var last = lines.last, !last.hasSuffix("…") {
            while last.count + 1 > perLine, let space = last.lastIndex(of: " ") { last = String(last[..<space]) }
            if last.count + 1 > perLine { last = String(last.prefix(max(1, perLine - 1))) }
            lines[lines.count - 1] = last + "…"
        }
        self.text = lines.joined(separator: "\n")
        self.size = size
        self.lineCount = max(1, lines.count)
    }
}

// MARK: - Paleta
// Cor cheia (em foco) ou vibrante: quando o widget da mesa esta fora de foco, o macOS tira as cores
// e transforma claridade em opacidade. Texto escuro sobre branco some (visto no Mac do Rafael, 1.4.1):
// por isso a etiqueta tambem usa texto branco sobre um branco translucido.

struct Palette {
    let vibrant: Bool
    let accent: Color
    let accentText: Color

    var background: Color { vibrant ? Color.white.opacity(0.16) : Retro.background }
    var text: Color { vibrant ? .white : Retro.ink }
    var muted: Color { vibrant ? Color.white.opacity(0.72) : Retro.muted }
    var card: Color { vibrant ? Color.white.opacity(0.12) : Retro.card }
    var titleFill: Color { vibrant ? Color.white.opacity(0.22) : accent }
    var titleText: Color { vibrant ? .white : accentText }
    var tagText: Color { .white }

    func tagFill(_ hex: String?) -> Color {
        vibrant ? Color.white.opacity(0.3) : category(hex)
    }

    func category(_ hex: String?) -> Color {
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
                .tracking(1.8)
            Spacer(minLength: 4)
            Text(compact ? "\(snap.openCount)" : dateLabel(snap.date))
                .font(Retro.font(11))
        }
        .lineLimit(1)
        .foregroundColor(pal.titleText)
        .padding(.horizontal, compact ? 12 : 14)
        .frame(height: compact ? 26 : 30)
        .background(pal.titleFill)
    }
}

// Etiqueta da categoria: bloco de cor com o nome, da largura do conteudo.
struct TagView: View {
    let name: String
    let color: Color
    let pal: Palette

    static let height: CGFloat = ceil(Layout.tagSize * FittedText.naturalLine) + 2 * Layout.tagPaddingV

    var body: some View {
        Text(name.uppercased())
            .font(Retro.font(Layout.tagSize))
            .tracking(0.5)
            .foregroundColor(pal.tagText)
            .lineLimit(1)
            .truncationMode(.tail)
            .minimumScaleFactor(0.9)
            .padding(.horizontal, 5)
            .frame(height: Self.height)
            .background(color)
    }
}

struct CardView: View {
    let card: WCard
    let fitted: FittedText
    let snap: WSnapshot
    let layout: Layout
    let pal: Palette

    static func height(_ fitted: FittedText, _ layout: Layout) -> CGFloat {
        2 * layout.cardPadding + TagView.height + layout.tagGap + fitted.height
    }

    var body: some View {
        let cat = snap.category(card.status)
        VStack(alignment: .leading, spacing: layout.tagGap) {
            TagView(name: cat?.name ?? card.status.replacingOccurrences(of: "raw:", with: ""),
                    color: pal.tagFill(cat?.color), pal: pal)
            Text(fitted.text)
                .font(Retro.font(fitted.size))
                .lineSpacing(fitted.spacing)
                .foregroundColor(pal.text)
                .lineLimit(fitted.lineCount)
                .fixedSize()
                .frame(height: fitted.height, alignment: .topLeading)
        }
        .padding(layout.cardPadding)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(pal.card)
    }
}

struct ColumnView: View {
    let project: WProject
    let snap: WSnapshot
    let layout: Layout
    let pal: Palette
    let size: CGSize

    static let headerHeight: CGFloat = ceil(Layout.headerSize * FittedText.naturalLine)
    static let moreHeight: CGFloat = ceil(Layout.moreSize * FittedText.naturalLine)

    // Cards que cabem inteiros na altura da coluna, guardando espaco para o "+N mais".
    private func visibleCards() -> [(card: WCard, fitted: FittedText)] {
        let width = size.width - 2 * layout.cardPadding
        var used = Self.headerHeight
        var out: [(card: WCard, fitted: FittedText)] = []
        for (i, card) in project.cards.prefix(layout.maxCards).enumerated() {
            let fitted = FittedText(card.text, width: width, size: layout.textSize, maxLines: layout.lines)
            let next = used + Layout.stackGap + CardView.height(fitted, layout)
            let isLast = i == project.cards.count - 1
            let reserve = isLast ? 0 : Layout.stackGap + Self.moreHeight
            if next + reserve > size.height { break }
            used = next
            out.append((card, fitted))
        }
        return out
    }

    var body: some View {
        let cards = visibleCards()
        VStack(alignment: .leading, spacing: Layout.stackGap) {
            Text(project.name.uppercased())
                .font(Retro.font(Layout.headerSize))
                .tracking(1.2)
                .foregroundColor(pal.text)
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(height: Self.headerHeight)
            if project.cards.isEmpty {
                Text("SEM NOVIDADES")
                    .font(Retro.font(9))
                    .foregroundColor(pal.muted)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            ForEach(Array(cards.enumerated()), id: \.offset) { _, c in
                CardView(card: c.card, fitted: c.fitted, snap: snap, layout: layout, pal: pal)
            }
            if project.cards.count > cards.count {
                Text("+\(project.cards.count - cards.count) mais")
                    .font(Retro.font(Layout.moreSize))
                    .foregroundColor(pal.muted)
                    .lineLimit(1)
                    .frame(height: Self.moreHeight)
            }
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
    }
}

// Medio, grande e extragrande: projetos lado a lado.
struct ColumnsBody: View {
    let snap: WSnapshot
    let layout: Layout
    let pal: Palette

    var body: some View {
        let shown = Array(snap.projects.prefix(layout.maxColumns))
        VStack(alignment: .leading, spacing: 4) {
            GeometryReader { geo in
                let n = CGFloat(max(1, shown.count))
                let width = max(0, (geo.size.width - layout.columnGap * (n - 1)) / n)
                HStack(alignment: .top, spacing: layout.columnGap) {
                    ForEach(Array(shown.enumerated()), id: \.offset) { _, p in
                        ColumnView(project: p, snap: snap, layout: layout, pal: pal,
                                   size: CGSize(width: width, height: geo.size.height))
                    }
                }
            }
            if snap.projects.count > shown.count {
                let hidden = snap.projects.count - shown.count
                Text(hidden == 1 ? "+1 projeto no app" : "+\(hidden) projetos no app")
                    .font(Retro.font(Layout.moreSize))
                    .foregroundColor(pal.muted)
                    .lineLimit(1)
            }
        }
        .padding(.horizontal, Layout.paddingH)
        .padding(.vertical, layout.paddingV)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// Pequeno: duas linhas por projeto, com um quadradinho por tarefa na cor da categoria.
struct SmallBody: View {
    let snap: WSnapshot
    let pal: Palette

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            ForEach(Array(snap.projects.prefix(5).enumerated()), id: \.offset) { _, p in
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(p.name.uppercased())
                            .tracking(1)
                            .foregroundColor(pal.text)
                        Spacer(minLength: 2)
                        Text("\(p.cards.count)")
                            .foregroundColor(pal.muted)
                    }
                    .font(Retro.font(10))
                    .lineLimit(1)
                    .frame(height: 11)
                    if p.cards.isEmpty {
                        Text("SEM NOVIDADES")
                            .font(Retro.font(8))
                            .foregroundColor(pal.muted)
                            .frame(height: 9)
                    } else {
                        HStack(spacing: 3) {
                            ForEach(Array(p.cards.prefix(12).enumerated()), id: \.offset) { _, c in
                                Rectangle()
                                    .fill(pal.category(snap.category(c.status)?.color))
                                    .frame(width: 9, height: 9)
                            }
                        }
                    }
                }
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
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
            .padding(14)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

// O conteudo ocupa o bloco inteiro do widget. O fundo (Palette.background) fica por conta
// do containerBackground, que o macOS recorta com os cantos arredondados.
struct PainelView: View {
    let snap: WSnapshot?
    let size: WSize
    let vibrant: Bool

    init(snap: WSnapshot?, size: WSize, vibrant: Bool = false) {
        _ = Retro.registered
        self.snap = snap
        self.size = size
        self.vibrant = vibrant
    }

    var body: some View {
        let pal = Palette.of(snap, vibrant: vibrant)
        VStack(spacing: 0) {
            if let snap = snap {
                TitleBar(snap: snap, compact: size == .small, pal: pal)
                if size == .small {
                    SmallBody(snap: snap, pal: pal)
                } else {
                    ColumnsBody(snap: snap, layout: Layout.of(size), pal: pal)
                }
            } else {
                EmptyBody(pal: pal)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
}
