# 工程宝更新模块

本目录提供 Windows 桌面版使用的更新检查、签名验证、断点续传、缓存校验及离线导入代码。

## 运行测试

在 Node.js 24 环境，从仓库根目录运行以下命令。测试使用 Node.js 自带工具、临时目录和运行时生成的测试密钥。

```shell
node --test update/app-update.test.mjs
```

## 接入

用 CommonJS 引入 app-update.cjs 并调用 createUpdater。传入已存在的用户数据目录 home、当前版本 current、可信发布公钥 publicKey 和 HTTPS 清单地址 feed。check 查询版本，download 接收安装文件，verifiedFile 在安装前重新验签并返回已核实的路径。桌面程序负责提示用户、保存工程并启动安装向导。

版本支持 X.Y.Z 和 X.Y.Z-beta.N。正式客户端只接受更新的正式版本。离线导入使用配套的 latest.json 和原名安装包。

本目录的代码授权见同目录 LICENSE。
