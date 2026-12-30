# AI 影像导演工作台 3.1

从剧本到镜头提示词，按项目、集、场、镜管理角色定妆、环境、动作、摄影和素材进度。支持剧本修订、视频采样与镜头模板，以及 Seedance、即梦和本机 ComfyUI 工作流。

## 在本机启动

需要 Node.js 22.13 或更高版本、npm 和 Git。首次安装需要联网。以下命令适用于 macOS 终端和 Windows PowerShell。

```sh
git clone https://github.com/xiaolanshuAI/ai-film-director.git
cd ai-film-director
npm run install:ci
node app/engine.test.mjs
node app/director.test.mjs
npm run build
node scripts/local-init.mjs
npm start -- --port 8787
```

用本机浏览器打开 <http://127.0.0.1:8787>。再次启动只需在仓库目录运行最后一行。初始化脚本仅创建缺失的表。每台电脑的数据库和对象存储在各自的 `.wrangler/state` 下，更新前请停服备份该目录。拉取代码不会同步剧本、任务或素材。

## 连接 ComfyUI

1. 在本机启动 ComfyUI，检查模型、节点和显存。在 ComfyUI 内先验证自己的 LTX 或 MiniMax H3 工作流能完成视频输出。此仓库不含模型、节点包或预配工作流。
2. 在仓库根目录新建 `workflows` 文件夹，把 `public/director_bridge.py` 复制进去。将可信、无密钥的 API 格式工作流 JSON 放在同一文件夹。不要把工作流放入公开资源目录 `public`。
3. 另开终端在仓库根目录运行 `python3 workflows/director_bridge.py --port 8188`。Windows 可用 `py -3 workflows/director_bridge.py --port 8188`。端口按本机 ComfyUI 修改。工作台若更换端口，需同时传入相同的 `--studio-port`。
4. 在工作台的本机生成面板填入终端显示的配对码，点击「检测本机与工作流」。核实文件、正向提示词节点、模型和输出节点后再提交一镜。桥接仅替换指定的文字输入，尺寸、时长、采样参数由工作流控制。若没有可选节点，请检查 API 图中是否有直接接收文本的输入。
5. 用任务编号核对 ComfyUI 历史记录，并在输出目录播放视频。任务入队只说明请求已接收。配对码仅供本机使用，按 Ctrl+C 关闭桥接程序。

## 数据与服务边界

- 本应用面向单用户本机运行，服务和桥接仅监听回环地址。不要将端口公开到互联网。请勿提交个人项目、生成素材、配对码、密钥或本地状态。
- 基础拆解可离线使用。大模型分析需要单独配置服务。ChatGPT / Codex 对话回写需要连接到同一实例的工具，下载代码不会自动关联任何托管站点。
- 选择云端分析或生成会向相应平台发送选定内容，可能产生费用。请先核对授权、接口和费用。仅使用本地节点时无需提供云端凭据。

## 镜头连续性、版本审片与本机预检

镜头按前镜、返场、母版或独立方式衔接。确认收尾后下游才能继承，指定变化依据并复查来源变动。版本审片在浏览器并排查看最多三个本地片段。抽帧提示黑场、疑似静帧和突变等风险，人物、服化与动作等由人复核。保存时间批注和修改提示词时不上传视频。浏览器需支持所选编码。

将新版 public/director_bridge.py 放到可信的本地 API 工作流目录，用实际 ComfyUI 端口启动，例如 python director_bridge.py --port 8194 --studio-port 8787。在视频生成页连接、选择工作流和正向文本节点，先预检再人工确认。预检只读节点定义、系统状态和队列，检查可枚举的模型选项、参数与接线，不加载模型。动态节点、显存峰值和实际成片需另行验证。仅在运行 ComfyUI 的电脑上配置此项。

在项目根目录运行 node app/continuity.test.mjs、node app/quality.test.mjs 和 python -B app/preflight_test.py。预检测试使用模拟接口，不会提交任务。
