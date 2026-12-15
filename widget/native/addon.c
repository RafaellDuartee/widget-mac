// Ponte Node-API: expoe reload(caminhoDoLog) para o main.js.
#include <node_api.h>

extern void painel_widget_reload(const char *log_path);

static napi_value Reload(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  char path[4096];
  size_t len = 0;
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 1 ||
      napi_get_value_string_utf8(env, argv[0], path, sizeof(path), &len) != napi_ok) {
    napi_throw_type_error(env, NULL, "reload(caminhoDoLog) espera um texto");
    return NULL;
  }
  painel_widget_reload(path);
  return NULL;
}

NAPI_MODULE_INIT() {
  napi_value fn;
  if (napi_create_function(env, "reload", NAPI_AUTO_LENGTH, Reload, NULL, &fn) != napi_ok ||
      napi_set_named_property(env, exports, "reload", fn) != napi_ok) {
    napi_throw_error(env, NULL, "falha ao iniciar painel-widget.node");
  }
  return exports;
}
