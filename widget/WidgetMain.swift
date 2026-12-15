// Ponto de entrada da extensao WidgetKit do Painel de Projetos.

import WidgetKit
import SwiftUI

struct PainelEntry: TimelineEntry {
    let date: Date
    let snap: WSnapshot?
}

struct PainelProvider: TimelineProvider {
    func placeholder(in context: Context) -> PainelEntry {
        PainelEntry(date: Date(), snap: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (PainelEntry) -> Void) {
        // Na galeria de widgets, mostra os dados reais se existirem, senao um exemplo.
        completion(PainelEntry(date: Date(), snap: SnapshotStore.load() ?? (context.isPreview ? .sample : nil)))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PainelEntry>) -> Void) {
        let entry = PainelEntry(date: Date(), snap: SnapshotStore.load())
        // O app pede atualizacao a cada mudanca. Isto e so uma garantia.
        let next = Date().addingTimeInterval(15 * 60)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

struct PainelEntryView: View {
    @Environment(\.widgetFamily) var family
    @Environment(\.widgetRenderingMode) var renderingMode
    let entry: PainelEntry

    var size: WSize {
        switch family {
        case .systemSmall: return .small
        case .systemMedium: return .medium
        case .systemExtraLarge: return .extraLarge
        default: return .large
        }
    }

    var body: some View {
        let vibrant = renderingMode != .fullColor
        PainelView(snap: entry.snap, size: size, vibrant: vibrant)
            .containerBackground(for: .widget) { Palette.of(entry.snap, vibrant: vibrant).background }
            .widgetURL(URL(string: "painelprojetos://abrir"))
    }
}

struct PainelWidget: Widget {
    let kind = "PainelProjetos"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PainelProvider()) { entry in
            PainelEntryView(entry: entry)
        }
        .configurationDisplayName("Painel de Projetos")
        .description("Seus projetos e tarefas em aberto, com a cor de cada categoria.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .systemExtraLarge])
        .contentMarginsDisabled()
    }
}

@main
struct PainelWidgetBundle: WidgetBundle {
    var body: some Widget {
        PainelWidget()
    }
}
