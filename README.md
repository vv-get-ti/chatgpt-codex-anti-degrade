# ChatGPT / Codex 被暗中降智、频繁限流？降智检测与解决方法、养号与多账号切换详细图文教程

> 感觉模型突然变笨、或者总是反复弹出 `Selected model is at capacity`？这份详细图文教程整理了 **3 种实测降智检测方法（鹈鹕测试、ModelTrace 指纹归因、叮咚鸡口令）**、**限流与降智恢复办法**、**日常养号习惯**，以及 **指纹浏览器 + 住宅代理 + Cockpit Tools 多账号切换全流程**。
>
> **如果你遇到的是登录要手机号验证、每次发消息重连 5 次、MCP/插件用不了等卡壳问题**，直接看系列下一篇：[👉 9 个卡壳问题详细图文解决办法（chatgpt-codex-fixes）](https://github.com/vv-get-ti/chatgpt-codex-fixes)

---

<a id="top-toc"></a>
## 📑 快速指路（点击直达对应章节）

- [🔍 第1章｜风控降智与检测模型智商方法（鹈鹕测试 / ModelTrace / 叮咚鸡口令）](#ch1)
- [⏸️ 第2章｜限流报错判断与恢复方法（Selected model is at capacity）](#ch2)
- [🛡️ 第3章｜日常养号（稳定使用单账号的环境与习惯）](#ch3)
- [🗂️ 第4章｜多账号养号管理与切换（指纹浏览器 + 住宅代理 + Cockpit Tools）](#ch4)
- [🔧 第5章｜常见问题速查](#ch5)


[↑ 回到快速指路](#top-toc)

---

<a id="ch1"></a>
## 🔍 第1章｜风控降智与检测模型智商方法

### ▶ 1.1 什么是账号风控降智

降智指的是 OpenAI 对异常账号触发了隐性风控：表面上没有封号（封号通常出现在多人共享账号、IP 频繁乱飘、用脏节点、中转反代或破限这类违规操作上），实际上悄悄把你当前使用的模型降了级。

举个例子：你在桌面端明明选的是 **GPT-6.2 Astra**，后台实际回答你的却换成了 **GPT-6 Luna**（也可能是更糟糕的模型）。用起来能明显感觉到回答质量变低，直接导致模型在你项目/论文上拉屎。

感觉账号模型被风控降智时，可以在 **Codex / ChatGPT 桌面端**跑下面三种测试验证。

### ▶ 1.2 方法一：鹈鹕骑自行车测试

新建会话，直接把下面这段提示词发给模型：

```text
创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制
```

- **未降智的 `GPT-6.2 Astra`（高思考强度）画出来的效果**：

![未降智的 GPT-6.2 Astra 生成的鹈鹕骑行 SVG](./images/anti-degrade/01-pelican-normal.png)

- **被降智账号画出来的鹈鹕（低思考强度与高思考强度）**——嗯……

![降智账号生成的鹈鹕骑自行车效果一](./images/anti-degrade/02-pelican-degraded-low.png)

![降智账号生成的鹈鹕骑自行车效果二](./images/anti-degrade/03-pelican-degraded-high.png)

### ▶ 1.3 方法二：ModelTrace 模型指纹测试

第二种方法是通过模型的指纹测试，核对后台实际跑的是哪个模型，以及它和当前所选模型是否一致。打开 [ModelTrace 模型指纹测试站](https://xqy2006.github.io/ModelTrace/) 按下面三步操作：

**第1步** 复制三次挑战的提示词

打开网站后，页面里有「挑战 1 / 挑战 2 / 挑战 3」三组测试，依次点击右侧「复制提示词」。

![ModelTrace 网站复制三次挑战提示词](./images/anti-degrade/04-modeltrace-challenges.png)

**第2步** 单独开三个新会话分别提问

在 Codex / ChatGPT 桌面端**单独新建三个独立会话**，一个会话只发一条提示词。

![在 Codex 桌面端单独开三个会话运行测试](./images/anti-degrade/05-codex-three-sessions.png)

**第3步** 粘贴输出并计算归因概率

把三次完整回答分别粘贴到网页对应的框里，点击「计算归因概率」，查看最可能模型和当前所选模型是否一致。

![ModelTrace 计算归因概率识别出 gpt-6.2-astra](./images/anti-degrade/06-modeltrace-result.png)

### ▶ 1.4 方法三：口令测试（野路子）

切到 **`GPT-6.2 Sol`** 发一句「`叮咚鸡`」，如果后台模型和你选择的模型一致，GPT-6.2 Sol 会接你的梗，回你「大狗叫」：

![GPT-6.2 Sol 回复叮咚鸡大狗叫](./images/anti-degrade/07-dingdongji-test.png)


[↑ 回到快速指路](#top-toc)

---

<a id="ch2"></a>
## ⏸️ 第2章｜限流报错判断与恢复方法

还有一种很恶心的风控是**限流**，典型表现是频繁重连 5 次，弹出 "Selected model is at capacity. Please try a different model."：

![Codex 频繁弹出 Selected model is at capacity 限流提示](./images/anti-degrade/08-capacity-rate-limit.png)

- **怎么区分正常负载和账号限流**：偶尔弹一两次，确实可能是官方服务器负载较高；连续频繁弹出就是账号被限流了。限流一般会伴随降智，遇到这种情况可以做个鹈鹕测试或指纹测试，确认有没有降智。
- **限流、降智的解决办法**：目前没有立刻解除的办法，最有效的方式是**停用静置 3–5 天**（风控重的话可能需要更长时间）。静置前清理一下账号的登录会话（Session）恢复效果通常会更好——不过**如果这个号之前用一次性接码做过手机验证，建议先看下面第 3 步的风险提醒再决定是否登出**。

清理 Session 具体步骤如下：

**第1步** 打开网页版 ChatGPT，点左下角头像进入「设置」

![在 ChatGPT 网页版左下角菜单点击设置](./images/anti-degrade/21-logout-step1.png)

**第2步** 左侧选「账户安全与登录」，右侧点进「活动会话」

![在设置页点击账户安全与登录并进入活动会话](./images/anti-degrade/22-logout-step2.png)

**第3步** 点击「全部登出」，然后停用静置 3–5 天等待恢复

![在活动会话页面点击全部登出清理所有设备会话](./images/anti-degrade/23-logout-step3.png)

> [!WARNING] 「全部登出」前的风险提醒
> 如果你这个账号**之前登录时弹过手机号验证**，且当时用的是**一次性接码**（现在已经收不到原号码短信），点「全部登出」后下次重新登录**万一触发二次验证，这个号可能就登不上了**。
> 因此请按自己账号情况斟酌是否做这一步——如果担心二验收不到码，可以直接跳过「全部登出」，只停用静置 3–5 天等自动恢复。


[↑ 回到快速指路](#top-toc)

---

<a id="ch3"></a>
## 🛡️ 第3章｜日常养号

长期稳定使用一个账号，注意以下几点：

### ▶ 3.1 账号使用习惯

经过测试和使用经验，风控主要和你的 GPT 账号、使用的 IP 以及使用方式有关：

- **不要多人共享账号**：尽量自己一个人使用，别多人共享，也别拿去做中转反代。如果还没有自己的独立号，可以参考 [ChatGPT 注册与 Plus 开通教程](https://github.com/vv-get-ti/chatgpt-plus-guide) 自己注册一个，新号在网页版日常聊 1–2 周后再去开订阅会稳很多。
- **多设备登录保持地区一致**：可以多设备登录，尽量保持同一个节点或同一地区出口，最好不要电脑挂美国、手机挂日本导致地区不同。

### ▶ 3.2 节点与 IP 要求

- **固定干净且延迟低的节点**：选纯净度还可以、延迟低的节点，往后这个账号一直固定用这个节点，别频繁变动 IP，尽量避开万人蹬的机场节点。
- **有条件可以自建 VPS 节点**：买台 VPS 搭建一个独享节点，能有效降低账号风控风险，就是成本会高一点。
- **使用 [ippure.com](https://ippure.com) 检测 IP 纯净度**：开着梯子打开该网站检测风险值，风险越低越好。不过我自己测试下来的感受是：**节点长期稳定、IP 干净更重要**——哪怕是机房 IP 也没关系，只要没有特别多人混用（自己独享，或者两三个人一起用都没问题）。


[↑ 回到快速指路](#top-toc)

---

<a id="ch4"></a>
## 🗂️ 第4章｜多账号养号管理与切换

如果你平时不常打开网页版、主要用 **Codex / ChatGPT 桌面端**，或者需要多账号养号管理与轮换，可以参考我自己一直在用的这套方案：**指纹浏览器 + 静态/粘性动态代理 + Cockpit Tools**。

### ▶ 4.1 指纹浏览器 + 代理隔离养号

多账号养号把每个号放在独立的浏览器窗口里挂着，平时不用频繁打开网页。

**第1步** 安装指纹浏览器

下载安装一款指纹浏览器（这里以**比特浏览器**为例，免费用户有 **10 个**永久可用的独立浏览器窗口；用其他指纹浏览器操作流程也一样）。

![比特浏览器免费版自带 10 个独立窗口额度](./images/anti-degrade/09-bitbrowser-home.png)

**第2步** 创建独立窗口并选择 SOCKS5

点左侧「浏览器窗口 → 创建窗口」，其他配置保持默认即可，重点在「代理设置」里选择「自定义代理」，代理类型选 **`Socks5`**，准备填入代理信息。

![比特浏览器创建窗口并选择 Socks5 代理](./images/anti-degrade/10-bitbrowser-socks5.png)

**第3步** 配置纯净住宅代理（静态或粘性动态）

手里有静态住宅代理的可以直接用静态；没有的话，选纯净度高的动态住宅代理就行。动态代理我推荐 [小辣椒](https://share.lajiaohttp.com/share/mfnphlfpt)，用下来速度比其他同类快一点，新人注册有 **2GB 免费流量**，平时网页挂着养号正好。

进入后台选「动态住宅代理 → 账密模式」，选定国家地区（比如 `US`），**会话类型勾选「粘性」并把时长尽量往长了设**，减少短时间内变动 IP（支持协议对应选 SOCKS5）：

![小辣椒动态住宅代理选择国家并开启粘性会话](./images/anti-degrade/11-lajiao-sticky-region.png)

点「生成」拿到代理链接，点右侧「复制」：

![生成代理链接并点击复制](./images/anti-degrade/12-lajiao-generate-link.png)

**第4步** 粘贴代理并登录要养的 GPT 账号

把复制的内容粘贴到指纹浏览器的「代理主机」框里，软件会自动识别端口和代理账号密码（没自动识别的对照网页手动填一下），点「代理检测」确认出口 IP 连通后保存。

![粘贴代理信息并完成连通检测](./images/anti-degrade/13-bitbrowser-paste-proxy.png)

启动浏览器窗口，在里面登录你要养的 GPT 账号即可。有多个账号就建多个独立窗口，不同窗口登录不同账号。

### ▶ 4.2 用 Cockpit Tools 切换 Codex 账号

账号在指纹浏览器里准备好之后，下载开源账号管理工具 [Cockpit Tools](https://github.com/jlcodes99/cockpit-tools)，就能在 Codex 里轻松切换账号（Antigravity、Claude Code 等常见 Agent 工具同样支持）。

![Cockpit Tools 多账号管理总览界面](./images/anti-degrade/14-cockpit-overview.png)

> [!IMPORTANT] 免费号暂缓绑定 + 本机节点地区说明
> 1. **免费号留到开会员后再绑定**：绑定相当于登录一次 Codex 并保存账号状态。如果账号还是免费版，暂时不用做这一步——免费账号登录 Codex 必定弹手机号验证，订阅会员后大概率不会弹（需要开通 Plus 可以去 [蔚灵 AI](https://weilingai.xyz/) 办理），等真要用的时候再去授权登录。
> 2. **本机梯子尽量和指纹浏览器代理同地区**：比如比特浏览器里用的是美国代理，本机跑 Codex 的梯子节点最好也选美国，用来减少风控风险。地区不一样也没关系，OpenAI 对这一块管得不算严，只要本机节点的 IP 只有你自己或者两三个人在用，通常都比较安全。

**第1步** 点击添加账号

在 Cockpit Tools 左侧切到「Codex」，点击右上角的 **`+`** 号。

![在 Cockpit Tools 的 Codex 页面点击加号](./images/anti-degrade/15-cockpit-add-account.png)

**第2步** 复制 OAuth 授权链接

「官方登录」和「OAuth 授权」两种方式都能选。这里演示 **OAuth 授权**：切到「OAuth 授权」标签页，点击授权链接右侧的复制按钮。

![切换至 OAuth 授权并复制授权链接](./images/anti-degrade/16-cockpit-oauth-copy.png)

**第3步** 粘贴到指纹浏览器完成授权

打开登录了目标账号的那个指纹浏览器窗口，把授权链接粘贴到地址栏打开：

![在指纹浏览器窗口粘贴打开授权链接](./images/anti-degrade/17-bitbrowser-open-oauth.png)

点击选择要登录的账号：

![选择要授权接入 Codex 的账号](./images/anti-degrade/18-openai-choose-account.png)

看到「✅ 授权成功」提示后关掉窗口即可。

![浏览器显示 Codex 授权成功](./images/anti-degrade/19-oauth-success.png)

**第4步** 一键切换账号与测智

回到 Cockpit Tools 就能看到账号信息和剩余额度。需要换号时，点击卡片底部的「切换」按钮就能换账号登录：

![在 Cockpit Tools 点击切换按钮换号](./images/anti-degrade/20-cockpit-switch.png)

比如你有 2 个 Plus 账号，一个 5 小时额度到期了，点切换就能换另一个接着用（如果不想维护多个号，也可以去 [首页](https://weilingai.xyz/#plans) 看看加购 [Codex 额度点数](https://weilingai.xyz/codex-credits) 或升级 [Pro 套餐](https://weilingai.xyz/chatgpt-pro)）。另外，Cockpit Tools 面板右上角还自带了一个**「账号测智」**功能（第 1 章的鹈鹕对比图就是它跑出来的），平时怀疑账号降智可以直接点一下测试。


[↑ 回到快速指路](#top-toc)

---

<a id="ch5"></a>
## 🔧 第5章｜常见问题速查

| 遇到的情况 | 处理办法 |
| :--- | :--- |
| 感觉所选的模型降智、回答质量下降 | 按第 1 章做鹈鹕测试或 [ModelTrace 指纹测试](https://xqy2006.github.io/ModelTrace/)，核对后台实际模型是否和所选模型一致 |
| 频繁重连并弹 `Selected model is at capacity` | 偶尔弹一两次可能是服务器负载高；连续频繁弹出就是限流，建议先在网页版「活动会话」点「全部登出」清理 Session 再停用静置 3–5 天（如曾用一次性接码过手机验证，担心二次验证可跳过登出直接静置） |
| 机房 IP 节点能不能用来养号？ | 可以。节点长期稳定、IP 干净更重要，只要没有特别多人混用，机房 IP 也能稳用 |
| 免费号接入 Cockpit Tools 弹手机号验证 | 免费号登 Codex 基本必弹验证；等订阅 Plus / Pro 会员后再走 OAuth 授权，大概率不会弹 |
| Plus 账号 5 小时额度用完怎么接着用？ | 可备 2 个 [Plus 账号](https://weilingai.xyz/chatgpt-plus) 用 Cockpit 切换，也可以加购 12 个月有效的 [Codex 点数](https://weilingai.xyz/codex-credits) 或升 [Pro](https://weilingai.xyz/chatgpt-pro) |


[↑ 回到快速指路](#top-toc)

---

> [!TIP] 交流与反馈
> 如果遇到新的风控形态，或想进群领不定期优惠券、开通会员前找客服免费核对账号状态，欢迎进交流群：QQ 群 `868912164`（[一键加群](https://qm.qq.com/q/3YI3ngZlgA)）｜官网指南：[https://weilingai.xyz/guides](https://weilingai.xyz/guides)

---

## 📚 ChatGPT & Codex 系列详细图文教程

- 📘 **新手入门**：[从 0 开始手把手教你注册 ChatGPT 与开通 Plus / Pro 会员（支持微信/支付宝）](https://github.com/vv-get-ti/chatgpt-plus-guide)
- 🛡️ **防降智养号**：[ChatGPT / Codex 被暗中降智、频繁限流？降智检测与解决方法、养号与多账号切换教程](https://github.com/vv-get-ti/chatgpt-codex-anti-degrade)
- 🔧 **卡壳问题解决**：[Codex / ChatGPT 桌面端重连 5 次、提示 at capacity、要验证手机号、插件用不了等 9 个问题解决办法](https://github.com/vv-get-ti/chatgpt-codex-fixes)
- 🌐 **官网指南与实时报价**：[蔚灵 AI 官网](https://weilingai.xyz/) ｜ [Plus 实时价](https://weilingai.xyz/chatgpt-plus) ｜ [Pro 实时价](https://weilingai.xyz/chatgpt-pro) ｜ [Codex 点数](https://weilingai.xyz/codex-credits)
