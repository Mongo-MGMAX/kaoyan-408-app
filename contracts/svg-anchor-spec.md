# SVG 锚点 v0.2

仅接收 UTF-8 内联 SVG，根 svg 必须声明 xmlns="http://www.w3.org/2000/svg" 和 viewBox="0 0 W H"（正整数）。几何元素限 g、path、rect、circle、line、polygon、polyline。属性仅 id、d、points、x、y、x1、x2、y1、y2、width、height、cx、cy、r、stroke、stroke-width、fill。颜色用 none 或六位十六进制。坐标使用数字，路径仅标准路径命令。禁止文本、脚本、引用、实体、DOCTYPE、事件、样式、动画和外部资源。图名与文字由视图以纯文本呈现。

id 匹配 ^[a-z][a-z0-9]*(-[a-z0-9]+)+$，建议 类型-功能-可选序号，如 mux-alubsrc、bus-w、port-alu-1。单图唯一，必须与 model.anchors 一一对应。跨版本保持语义，换功能就换 ID。每个舞台实例隔离命名空间，Overlay 与底图共用 viewBox。试题层不显示解答高亮。只允许通过验证的几何图进入受控渲染器。