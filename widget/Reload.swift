// painel-widget-reload: o app chama este pequeno programa depois de gravar o widget.json,
// para o macOS redesenhar o widget sem esperar a proxima atualizacao agendada.

import WidgetKit
import Foundation

WidgetCenter.shared.reloadAllTimelines()
// A chamada e assincrona: espera um instante antes de sair.
Thread.sleep(forTimeInterval: 1.0)
