{{< reader-block "Note" "译者注" >}}
原课本页的 27 处数据链接（11 个唯一文件，含照源保留的 `birthsmokers.txt.txt` 双扩展名）均使用相对 `assets/...` 路径。按 2026-12-24 实测，这些链接全部返回 HTTP 200 的 STAT 501 首页 HTML（82,139 bytes），并非 `.txt` 数据文件。链接按源保留、未替换；请勿把 HTTP 200 当作数据可下载，需要数据的读者应通过官方原课数据入口或原始资料获取。
{{< /reader-block >}}

## 计算总体均值的 t 区间

总体均值的 t 区间（t-interval）给出未知总体均值 μ 的一个估计区间。

1. 选择 **Stat** > **Basic Statistics** > **1 Sample t**……
2. 使用下拉选项选择 “**Samples in columns**”。
3. 选择要分析的变量（双击该变量，或将其高亮选中后单击一次 “Select”），使其出现在标有 “**Variables**” 的框中。
4. 选择 “**Options**”……在标有 “**Confidence level**” 的框中输入所需的置信水平，默认值为 95.0。（忽略标有 “**Alternative**” 的框。）
5. 选择 **OK**。
6. 选择 **OK**。输出将出现在会话窗口（session window）中。

### 示例

美国国家研究委员会（US National Research Council）目前建议，11 至 50 岁的女性每天摄入 15 毫克铁。一个由 25 名此类美国女性组成的随机样本，其铁摄入量见数据集（[Irondef 数据](https://online.stat.psu.edu/stat501/assets/irondef.txt)）。在 95% 置信水平下，所有美国女性的平均铁摄入量是多少？

[原课视频（官网嵌入）](https://www.youtube.com/embed/JWe1sg8pukE)

## 将数值数据编码为数值数据

Minitab 可用于把一列数值转换（或“编码”）为另一列数值。当你想为回归模型中的定性预测变量（qualitative predictor variables）创建虚拟指示变量（dummy indicator variables）时，这个过程特别有用。

1. 在 Minitab 中，选择 **Data** > **Recode** > **to Numeric**……
2. 在标有 “**Recode** values in the following columns” 的框中，指定要编码的数值变量名。
3. 在标有 “**Method**” 的框中，指定对上述取值进行重新编码的方法。
4. 例如，若要重新编码一个取值范围，请在标有 “**Lower endpoint**” 和 “**Upper endpoint**” 的框中输入数值端点，并输入你希望该范围对应的 “**Recoded Value**”。请确保对你想编码的变量的每一个可能取值都这样做。
5. 选择 **OK**。新变量应出现在你的工作表中。

> **注意：** 如果你要创建的数值变量不止一个，就必须分别对每一个进行编码。

### 示例

《体育画报》（Sports Illustrated）发表了一项研究的结果，该研究旨在确定职业高尔夫球手的推杆水平。该数据集（[puttgolf 数据](https://online.stat.psu.edu/stat501/assets/puttgolf.txt)）包含职业高尔夫球手在 15 场锦标赛中推杆的长度（*x*）和推杆成功率（*y*）的数据。数据集中只包含距球洞 2 至 20 英尺的推杆。要为数据拟合一个两段的分段线性回归函数——在 *x* = 10 处相接——你必须创建一个新的数值型虚拟变量，比如 “dummy”：当 *x* ≤ 10 时取 0，当 *x* > 10 时取 1。请使用 Minitab 把数值变量 length 编码为数值变量 dummy。

[原课视频（官网嵌入）](https://www.youtube.com/embed/pUzVuZILdW4)

## 将文本变量编码为数值变量

Minitab 可用于把一列文本值转换（或“编码”）为另一列数值。

1. 在 Minitab 中选择 **Data** > **Recode** > to **Numeric**……
2. 在标有 “**Recode values** in the following columns” 的框中，指定要编码的文本变量名。
3. 在 “**Method**” 下，选择 “**Recode individual values**” 选项。
4. 对于要编码的变量的每一个取值，在标有 “**Recoded value**” 的框中输入该文本值。请确保对你想编码的文本变量的每一个可能取值都这样做。
5. 选择 **OK**。新的数值变量应出现在你的工作表中。如果愿意，你可以在工作表中用一个更有意义的标签重命名该列。

> **注意：** 如果你要创建的文本变量不止一个，就必须分别对每一个进行编码。

### 示例

该数据集（[Birth Smokers 2](https://online.stat.psu.edu/stat501/assets/birthsmokers2.txt)）包含 32 位母亲所生婴儿的出生体重（*y* = Wgt）、妊娠期长度（$x_{1}$ = Gest）以及母亲的吸烟状况（$x_{2}$ = Smokes，是或否）等数据。如果你想拟合一个包含吸烟状况的多元回归模型，首先必须在工作表中创建一个数值变量，比如 dummy：当 Smokes = yes 时它等于 1，当 Smokes = no 时它等于 0。请在工作表中创建这个虚拟变量。

[原课视频（官网嵌入）](https://www.youtube.com/embed/3ykNUxWOOLo)

## 进行最佳子集回归

1. 选择 **Stat** > **Regression** > **Best Subsets**……
2. 在标有 “**Response**” 的框中，指定响应。
3. 在标有 “**Free predictors**” 的框中，指定希望模型考虑纳入的预测变量。（不要包含随后在 “**Predictors in all models**” 框中指定的预测变量。）
4. （可选）在标有 “**Predictors in all models**” 的框中，指定所有必须在所考虑的每个模型中都包含的预测变量。
5. 选择 **OK**。输出将出现在会话窗口中。

### 示例

研究人员想了解水泥的组成如何影响水泥硬化过程中释放的热量。因此，他们测量并记录了 13 批水泥的下列数据（[Cement 数据](https://online.stat.psu.edu/stat501/assets/cement.txt)）：

- 响应 *y*：水泥硬化过程中每克释放的热量（卡）
- 预测变量 $x_{1}$：铝酸三钙（tricalcium aluminate）的百分比
- 预测变量 $x_{2}$：硅酸三钙（tricalcium silicate）的百分比　预测变量 x3：铁铝酸四钙（tetracalcium alumino ferrite）的百分比
- 预测变量 $x_{4}$：硅酸二钙（dicalcium silicate）的百分比

请进行最佳子集回归。在此过程中，要求预测变量 x2 被包含在所有所考虑的模型中。

[原课视频（官网嵌入）](https://www.youtube.com/embed/TRAJkf_QF9U)

## 进行回归误差的正态性检验

如果你还没有这样做，请先存储你打算用来进行 Ryan-Joiner 相关检验的残差。

1. 选择 **Stat** > **Regression** > **Regression** > **Fit Regression Model**……
2. 指定响应和预测变量。
3. 选择 **Storage**……在 **Diagnostic Measures** 下，选择你想存储的残差类型（和/或影响度量）。选择 **OK**。
4. 选择 **OK**。所请求的残差（和/或影响度量）将存储在你的工作表中。

一旦 Minitab 将残差存储在你的工作表中：

1. 选择 **Stat** > **Basic Statistics** > **Normality Test**……
2. 在标有 “**Variable**” 的框中，指定包含这些残差的变量名（Minitab 会将其命名为 RESI1、RESI2、……之类）。
3. 在 **Tests for Normality** 下，选择 **Anderson-Darling**、**Ryan-Joiner** 或 **Kolmogorov-Smirnov**。
4. 选择 **OK**。此时应出现一个新图形窗口，其中包含所请求的正态概率图。

### 示例

该数据集（[Adaptive 数据](https://online.stat.psu.edu/stat501/assets/adaptive.txt)）包含 *n* = 21 名发绀型心脏病（cyanotic heart disease）儿童的 Gesell 适应性得分和年龄（单位：月）。在把响应 *y* = score 对预测变量 *x* = age 回归后，使用所得的残差检验误差项是否服从正态分布。

[原课视频（官网嵌入）](https://www.youtube.com/embed/N_KzcZmgjVc)

## 进行逐步回归

1. 选择 **Stat** > **Regression** > **Regression** > **Fit Regression Model**……
2. 在标有 “**Response**” 的框中，指定响应。
3. 在标有 “**Continuous Predictors**” 的框中，指定希望模型考虑纳入的全部预测变量。
4. 单击 **Stepwise** 按钮。
5. 在 **Method** 下拉选项中选择 “**Stepwise**”。
6. （可选）使用 “**Potential terms**” 框下方的按钮，指定要在每个模型中都包含的项，即指定所有必须在所考虑的每个模型中都包含的预测变量。
7. （可选）指定 **Alpha to enter** 和 **Alpha to remove** 显著性水平。两者的默认值均为 0.15。
8. 勾选标有 “Display the table of model selection details using the pull-down to select **Include details for each step**” 的框。
9. 选择 **OK**。
10. 选择 **OK**。输出将出现在会话窗口中。

### 示例

研究人员想了解水泥的组成如何影响水泥硬化过程中释放的热量。因此，他们测量并记录了 13 批水泥的下列数据（[Cement 数据](https://online.stat.psu.edu/stat501/assets/cement.txt)）：

1. 响应 *y*：水泥硬化过程中每克释放的热量（卡）
2. 预测变量 $x_{1}$：铝酸三钙的百分比
3. 预测变量 $x_{2}$：硅酸三钙的百分比
4. 预测变量 $x_{3}$：铁铝酸四钙的百分比
5. 预测变量 $x_{4}$：硅酸二钙的百分比

请对该数据集进行逐步回归。令 $\alpha_{E}$ = $\alpha_{R}$ = 0.15。在此过程中，要求预测变量 $x_{2}$ 被包含在所有所考虑的模型中。α to enter = 0.15，α to remove = 0.15。应你的要求，逐步回归过程在每个模型中包含了下列项：x2

{{< reader-block "Note" "译者注" >}}
原源此句写作 “included these terms in every module”；按上下文，“module” 应为 “model”（模型）。译文按“模型”译出，其余照源。
{{< /reader-block >}}

[原课视频（官网嵌入）](https://www.youtube.com/embed/6rcBRtSptAY)

## 进行失拟检验

1. 选择 **Stat** > **Regression** > **Regression …** > **Fit Regression Model** …
2. 指定响应和预测变量。
3. Minitab 会自动识别数据中的重复观测，并默认生成带纯误差（Pure error）的失拟（Lack of Fit）检验。
4. 选择 **OK**。输出将出现在会话窗口中。

### 示例

该数据集（[Bluegills 数据](https://online.stat.psu.edu/stat501/assets/bluegills.txt)）包含 *n* = 78 条蓝鳃太阳鱼（bluegill fish）的长度（单位：毫米）和年龄（单位：年）。是否有充分证据可以断定，蓝鳃太阳鱼的 *y* = length 与 *x* = age 之间存在线性失拟？

[原课视频（官网嵌入）](https://www.youtube.com/embed/D0tNS-BX-NY)

## 对总体相关系数 P 进行假设检验

{{< reader-block "Note" "译者注" >}}
原源本节标题以大写字母 P 表示总体相关系数；本节正文和推导均使用希腊字母 ρ。标题照源保留，正文中的符号照源使用 ρ。
{{< /reader-block >}}

在关于相关系数 *r* 和决定系数 $r^{2}$ 的讨论中，还有一点我们尚未强调：这两个量概括的只是*样本中*线性关系的强度。如果我们得到另一个样本，就会得到不同的相关系数、不同的 $r^{2}$ 值，从而可能得到不同的结论。如往常一样，我们希望*对总体得出结论*，而不只是对样本。为此，我们必须进行假设检验或计算置信区间。本节学习如何对总体相关系数 *ρ*（希腊字母 “rho”）进行假设检验。

顺便问一下，这个话题在回归分析的四个步骤中处于什么位置？

- 模型设定（Model formulation）
- 模型估计（Model estimation）
- 模型评价（Model evaluation）
- **模型使用**（Model use）

这是一种我们*使用模型*来回答具体研究问题的情形，即两个定量变量之间是否存在线性关系。

一般来说，当哪个变量应被视为响应并不明显时，研究者应使用对总体相关系数 *ρ* 的假设检验来了解两个变量之间是否存在线性关联。让我们用两个不同研究问题的例子来阐明这一点。

我们之前学过，要评估皮肤癌死亡率与纬度之间是否存在线性关系，可以执行下列两种检验之一：

- 用于检验 $H_{0}$: $\beta_{1}$ = 0 的 *t* 检验
- 用于检验 $H_{0}$: $\beta_{1}$ = 0 的方差分析 *F* 检验

这是因为，显然应把纬度当作预测变量、把皮肤癌死亡率当作响应。假设我们想评估丈夫的年龄与其妻子的年龄之间是否存在线性关系。在这种情况下，可以把丈夫的年龄或妻子的年龄作为响应。

在这类情形中，我们使用**检验总体相关系数的 *t* 检验**（原假设 $H_{0}$: *ρ* = 0）来回答关于线性关系是否存在的研究问题。

### 示例

我们直接开始吧！我们按照标准的假设检验步骤，对总体相关系数 *ρ* 进行假设检验。首先，我们给出原假设和备择假设：

**原假设** $H_{0}$: *ρ* = 0  
**备择假设** $H_{A}$: *ρ* ≠ 0 或 $H_{A}$: *ρ* < 0 或 $H_{A}$: *ρ* > 0

其次，我们使用下面的公式计算检验统计量的值：

**检验统计量**：$t^{*}=\frac{r \sqrt{n-2}}{\sqrt{1-r^{2}}}$

第三，我们使用所得的检验统计量计算 *P* 值。如往常一样，*P* 值回答的问题是：“如果原假设为真，我们得到像现在这样极端的检验统计量 *t*\* 的可能性有多大？”*P* 值通过参照自由度为 *n* − 2 的 *t* 分布来确定。

最后，我们作出决策：

- 如果 *P* 值小于显著性水平 α，我们拒绝原假设、支持备择假设。我们得出结论：“在 α 水平下，有充分证据可以断定，预测变量 *x* 与响应 *y* 在总体中存在线性关系。”
- 如果 *P* 值大于显著性水平 α，我们无法拒绝原假设。我们得出结论：“在 α 水平下，证据不足以断定，预测变量 *x* 与响应 *y* 在总体中存在线性关系。”

让我们对丈夫年龄与妻子年龄的数据执行假设检验，其中基于 *n* = 170 对夫妇的样本相关系数为 *r* = 0.939。为了检验 $H_{0}$: *ρ* = 0 对备择假设 $H_{A}$: *ρ* ≠ 0，我们得到如下检验统计量：

$t^{*}=\frac{r \sqrt{n-2}}{\sqrt{1-r^{2}}}=\frac{0.939 \sqrt{170-2}}{\sqrt{1-0.939^{2}}}=35.39$

为了得到 *P* 值，我们需要把检验统计量与自由度为 168 的 *t* 分布进行比较（因为 170 − 2 = 168）。具体来说，我们需要求出观测到比 35.39 更极端的检验统计量的概率，然后由于我们进行的是双侧检验，再把这个概率乘以 2。Minitab 在这里帮我们完成了这项工作：

#### 自由度为 168 的 Student t 分布

| x | P ( X <= x ) |
| --- | --- |
| 35.3900 | 1.0000 |

输出告诉我们，得到小于 35.39 的检验统计量的概率大于 0.999。因此，得到大于 35.39 的检验统计量的概率小于 0.001。接下来，乘以 2，我们便确定 *P* 值小于 0.002。由于 *P* 值很小——比如小于 0.05——我们可以拒绝原假设。在 α = 0.05 水平下，有充分的统计证据可以断定，丈夫的年龄与妻子的年龄之间存在显著的线性关系。

顺便说一句，我们可以让 Minitab 这类统计软件替我们完成所有这些繁琐的工作。这样做时，Minitab 报告：

| Pearson correlation of WAge and HAge= 0.939 |
| --- |
| P-Value = 0.000 |

应当注意，我们学过的三种用于检验线性关系是否存在的假设检验——检验 $H_{0}$: $\beta_{1}$ = 0 的 *t* 检验、检验 $H_{0}$: $\beta_{1}$ = 0 的方差分析 *F* 检验，以及检验 $H_{0}$: *ρ* = 0 的 *t* 检验——总会得到相同的结果。例如，如果我们把丈夫的年龄（“HAge”）当作响应、把妻子的年龄（“WAge”）当作预测变量，每种检验给出的 *P* 值都是 0.000…… < 0.001：

回归方程为 **HAge= 3.59 + 0.967 WAge**  
使用了 170 个案例；48 个案例含有缺失值。

| Predictor | Coef | SE Coef | T | P |
| --- | --- | --- | --- | --- |
| Constant | 3.590 | 1.159 | 3.10 | 0.002 |
| WAge | 0.96670 | 0.02742 | **35.25** | **0.000** |

S = 4.069 R-Sq = 88.1% R-sq(adj) = 88.0%

#### 方差分析

| Source | DF | SS | MS | F | P |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 20577 | 20577 | **1242.51** | **0.000** |
| Error | 168 | 2782 | 17 |  |  |
| Total | 169 | 23359 |  |  |  |

Pearson correlation of WAge and HAge = 0.939  
P-Value = **0.000**

同样地，如果我们把妻子的年龄（“WAge”）当作响应、把丈夫的年龄（“HAge”）当作预测变量，每种检验给出的 *P* 值都是 0.000…… < 0.001：

回归方程为 **WAge= 1.57 + 0.911 HAge**  
使用了 170 个案例；48 个案例含有缺失值。

| Predictor | Coef | SE Coef | T | P |
| --- | --- | --- | --- | --- |
| Constant | 1.574 | 1.150 | 1.37 | 0.173 |
| WAge | 0.96670 | 0.02742 | **35.25** | **0.000** |

S = 3.951 R-Sq = 88.1% R-sq(adj) = 80%

{{< reader-block "Note" "译者注" >}}
第二组输出对应以 WAge 为响应、HAge 为预测变量的回归，但原源的系数表仍列出 “WAge | 0.96670 | 0.02742 | **35.25** | **0.000**”，与上一组（HAge 对 WAge）的预测变量行完全相同，也与本组给出的回归方程 WAge = 1.57 + 0.911 HAge 不一致；此外，R-sq(adj) = 80% 与 R-Sq = 88.1%、n = 170 不符（按 1 − (1 − 0.881) × (169/168) 计算，调整后的值约为 88.0%）。以上数值均照源保留，未作改动。
{{< /reader-block >}}

#### 方差分析

| Source | DF | SS | MS | F | P |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 19396 | 19396 | **1242.51** | **0.000** |
| Error | 168 | 2623 | 17 |  |  |
| Total | 169 | 22019 |  |  |  |

Pearson correlation of WAge and HAge = 0.939  
P-Value = **0.000**

因此，严格来说，用什么检验来获得 *P* 值并不重要，你总会得到相同的 *P* 值。不过，你应当报告那项对你的具体情况有意义的检验结果：

- 如果其中一个变量可以明确地认定为响应，就报告你进行了用于检验 $H_{0}$: $\beta_{1}$ = 0 的 *t* 检验或 *F* 检验结果。（用 *x* 预测 *y* 是否合理？）
- 如果哪个变量是响应并不明显，就报告你进行了用于检验 $H_{0}$: *ρ* = 0 的 *t* 检验。（只是考察 *x* 与 *y* 之间的关联是否合理？）

最后还有一点……如往常一样，我们应当澄清什么时候可以使用检验 $H_{0}$: *ρ* = 0 的 *t* 检验。这些准则是对简单线性回归模型的 “LINE” 假设的直接推广。在以下情况下可以使用：

- 当哪个变量是响应并不明显时。
- 当（*x*, *y*）数据对是来自二元正态总体（bivariate normal population）的随机样本时。
    - 对每个 *x*，各个 *y* 都服从方差相等的正态分布。
    - 对每个 *y*，各个 *x* 都服从方差相等的正态分布。
    - 或者，*y* 可以被视为 *x* 的线性函数；
    - 或者，*x* 可以被视为 *y* 的线性函数。
- （*x*, *y*）数据对相互独立。

## 创建交互变量

为了在 Minitab 的回归模型中输入交互项，你必须先在工作表中创建包含交互项的一列或多列。

1. 选择 **Calc** > **Calculator…**
2. 在标有 **Store the result in variable** 的框中，指定你想用来存储交互项的列（或新变量的名称，例如 *x1x2*）。
3. 在标有 **Expression** 的框中，将组成交互项的两个预测变量相乘。例如，如果你想在 *x1* 与 *x2* 之间创建交互项，就使用计算器把它们相乘：`'x1'*'x2'`。
4. 选择 **OK**。新变量 *x1x2* 应出现在你的工作表中。

### 示例

该数据集（[Birth smokers 数据](https://online.stat.psu.edu/stat501/assets/birthsmokers.txt.txt)）包含 32 位母亲所生婴儿的出生体重（*y* = Wgt）、妊娠期长度（*x1* = Gest）以及（*x2* = Smoke，母亲吸烟取 1，否则取 0）等数据。如果你想拟合一个允许妊娠期长度与吸烟之间存在交互作用的多元回归模型，首先必须在工作表中创建一个变量，比如 GestSmoke，用来包含该交互项。请使用 Minitab 的计算器在工作表中创建这个交互项。

[原课视频（官网嵌入）](https://www.youtube.com/embed/A3DDUALt3LA)

## 创建残差图

1. 选择 **Stat** > **Regression** > **Regression** … > **Fit Regression Model** …
2. 指定响应和预测变量。
3. 在 **Graphs**… 下：
    - 在 **Residuals for Plots** 下，选择 **Regular** 或 **Standardized**。
    - 在 **Residuals Plots** 下，选择所需类型的残差图。如果你想创建残差对预测变量的图，就在标有 **Residuals versus the variables** 的框中指定预测变量。
    - 选择 **OK**。
4. 选择 **OK**。标准回归输出将出现在会话窗口中，残差图将出现在新窗口中。

### 示例

该数据集（[Bluegills 数据](https://online.stat.psu.edu/stat501/assets/bluegills.txt)）包含 *n* = 78 条蓝鳃太阳鱼的长度（单位：毫米）和年龄（单位：年）。将 *y* = length 作为响应、*x* = age 作为预测变量，请求绘制标准化残差的正态概率图以及标准化残差对拟合值的图。

[原课视频（官网嵌入）](https://www.youtube.com/embed/RbKYQ6kh6XY)

## 创建基本散点图

基本的“散点图”（scatter plot）命令绘制响应变量 y 对预测变量 x 的简单散点图。

1. 选择 **Graph** > **Scatterplot** ……
2. 选择图类型 “**Simple**”。
3. 在提供的框中指定你的 Y 变量和 X 变量。
4. 选择 OK。将出现一个包含该散点图的新窗口。

### 示例

《体育画报》发表了一项研究的结果，该研究旨在确定职业高尔夫球手的推杆水平。该数据集（[Putt golf 数据](https://online.stat.psu.edu/stat501/assets/puttgolf.txt)）包含职业高尔夫球手在 15 场锦标赛中推杆的长度和推杆成功百分比的数据。数据集中只包含距球洞 2 至 20 英尺的推杆。

以 *y* = success 对 *x* = length 所作的图，对这两个变量之间的关系有何提示？

[原课视频（官网嵌入）](https://www.youtube.com/embed/ezQ9in8GfSA)

## 创建拟合线图

“拟合线图”（fitted line plot）命令是获得响应 *y* 与预测变量 *x* 之间估计回归函数的一种方法。“拟合线图”命令不仅给出估计的回归函数，还给出带有估计回归函数的数据散点图。

1. 选择 **Stat** > **Regression** > **Fitted Line Plot**……
2. 在标有 “**Response (Y)** ” 的框中，指定所需的响应变量。
3. 在标有 “**Predictor (X)** ” 的框中，指定所需的预测变量。
4. 选择 **OK**。将出现一个包含拟合线图的新窗口。

### 示例

《体育画报》（*Sports Illustrated*）发表了一项研究的结果，该研究旨在确定职业高尔夫球手的推杆水平。该数据集（[Putt golf 数据](https://online.stat.psu.edu/stat501/assets/puttgolf.txt)）包含职业高尔夫球手在 15 场锦标赛中推杆的长度和推杆成功百分比的数据。数据集中只包含距球洞 2 至 20 英尺的推杆。

*y* = success 与 *x* = length 之间估计的线性关系是什么？

[原课视频（官网嵌入）](https://www.youtube.com/embed/PCHToKgQAVk)

## 创建带置信带与预测带的拟合线图

1. 选择 **Stat** > **Regression** > **Fitted line plot**……
2. 指定响应和预测变量。
3. 选择 **Options**……在 **Display Options** 下，选择 **Display confidence interval** 和 **Display prediction interval**。指定所需的置信水平——默认为 95%。选择 **OK**。
4. 选择 **OK**。将出现一个包含拟合线图的新窗口。

### 示例

对于年龄和性别相同的人，身高通常被认为是体重的良好预测变量。该数据集（[HT/WT Males 数据](https://online.stat.psu.edu/stat501/assets/htwtmales.txt)）包含 14 名 19 至 26 岁男性的样本的身高（ht，单位：厘米）和体重（wt，单位：千克）。

1. 求一名随机选取的、年龄 19 至 26 岁男性的体重的 95% 预测带。
2. 求所有年龄 19 至 26 岁男性平均体重的 95% 置信带。

[原课视频（官网嵌入）](https://www.youtube.com/embed/E7OWLNpBv54)

## 创建简单的散点图矩阵

为一组变量创建散点图矩阵，是可视化每对变量之间关系的好方法。

1. 选择 **Graph** > **Matrix plot**……
2. 在 Matrix of plots 下，选择 **Simple** 图。
3. 在标有 **Graph variables** 的框中，指定要纳入图的变量。
4. 选择 **OK**。应出现一个包含散点图矩阵的新图形窗口。

### 示例

利用该数据集（[IQ Size 数据](https://online.stat.psu.edu/stat501/assets/iqsize.txt)），创建四个变量中每一对变量的散点图矩阵。

[原课视频（官网嵌入）](https://www.youtube.com/embed/lJADom5wKH0)

## 创建相关矩阵

1. 选择 **Stat** > **Basic statistics** > **Correlation**……
2. 在标有 **Variables** 的框中，指定你希望对其计算相关系数的两个（或更多）变量。
3. 如果你希望得到 *P* 值，以检验每个总体相关系数是否为 0，就单击一次标有 **Display p-values** 的框，在其中打上勾。
4. 选择 **OK**。输出将出现在会话窗口中。

### 示例

使用（[IQ Size 数据](https://online.stat.psu.edu/stat501/assets/iqsize.txt)）数据集，估计四个变量中每对变量之间的相关性。

**没有视频——只有输出……**

## 显示数据

1. 在 Minitab 中，选择 **Data > Display Data**……
2. 在标有 **Columns, constants, and matrices to display** 的框中，指定要显示的变量。
3. 选择 **OK**。数据将显示在会话窗口中。

### 示例

显示（[Adaptive 数据](https://online.stat.psu.edu/stat501/assets/adaptive.txt)）数据集中包含的数据。

[原课视频（官网嵌入）](https://www.youtube.com/embed/jL2RW-_qvV4)

## 求响应的置信区间与预测区间

1. 选择 **Stat** > **Regression** > **Regression** > **Fit Regression Model** …
2. 指定响应和预测变量。
3. 选择 **OK**。输出将出现在会话窗口中。

接下来，在刚刚运行完这个回归后，回到主菜单：

1. 选择 **Stat** > **Regression** > **Regression** > **Predict** …
2. 指定响应。
3. 指定 *x* 的取值（“**Enter individual values**”），或指定包含多个 *x* 值的列名（“**Enter columns of values**”）。
4. 选择 **Options**……指定 **Confidence level**——默认值为 95%。选择 **OK**。
5. 选择 **OK**。输出将出现在会话窗口中。

### 示例

对于年龄和性别相同的人，身高通常被认为是体重的良好预测变量。该数据集（[HT/WT Males 数据](https://online.stat.psu.edu/stat501/assets/htwtmales.txt)）包含 14 名 19 至 26 岁男性的样本的身高（ht，单位：厘米）和体重（wt，单位：千克）。

1. 求一名随机选取的、年龄 19 至 26 岁、身高 170 厘米的男性体重的 95% 预测区间。
2. 求所有年龄 19 至 26 岁、身高 170 厘米男性平均体重的 95% 置信区间。

[原课视频（官网嵌入）](https://www.youtube.com/embed/vgHl8R-opTI)

## 求 t 临界值

如果你使用临界值方法进行基于 *t* 统计量的假设检验，可能需要求出 *t* 临界值。

1. 选择 **Calc** > **Probability Distributions** > **t** ……
2. 单击标有 “**Inverse cumulative probability**” 的按钮。（忽略标有 “**Noncentrality parameter**” 的框，即保持默认值 0 不变。）
3. 在标有 “**Degrees of Freedom**” 的框中输入自由度数值。
4. 单击标有 “**Input Constant**” 的按钮。在框中输入你想求对应 *t* 值的累积概率。
5. 选择 **OK**。该 *t* 值将出现在会话窗口中。

### 示例

美国国家研究委员会目前建议，11 至 50 岁的女性每天摄入 15 毫克铁。

是否有证据表明，美国女性总体平均摄入的铁少于建议的 15 毫克？也就是说，我们是否应拒绝原假设 $H_{0}$: μ = 15 而接受备择假设 $H_{A}$: μ < 15？

一个由 25 名此类美国女性组成的随机样本的 [Iron Intakes 数据](https://online.stat.psu.edu/stat501/assets/irondef.txt) 得到 *t* 统计量 -1.48。

如果我们想按 α = 0.05 的水平进行检验，应当使用哪个 *t* 临界值与 *t* 统计量比较？

[原课视频（官网嵌入）](https://www.youtube.com/embed/a8gQjXhBzUg)

## 求基于 t 的 P 值

如果你使用 *P* 值方法进行基于 *t* 统计量的假设检验，可能需要求出 *P* 值。

1. 选择 **Calc** > **Probability Distributions** > **t**……
2. 单击标有 “**Cumulative probability**” 的按钮。
3. 在标有 “**Degrees of freedom**” 的框中输入自由度数值。
4. 单击标有 “**Input constant**” 的按钮。在框中输入你想求对应累积概率的检验统计量。
5. 选择 **OK**。服从 *t* 分布、自由度等于上述数值的随机变量小于或等于该检验统计量的概率，将出现在会话窗口中。
6. 对于下尾检验，*P* 值就是这个概率；对于上尾检验，*P* 值等于 1 减去这个概率。对于双尾检验，将单尾概率乘以 2。

### 示例

美国国家研究委员会目前建议，11 至 50 岁的女性每天摄入 15 毫克铁。

是否有证据表明，美国女性总体平均摄入的铁少于建议的 15 毫克？也就是说，我们是否应拒绝原假设 $H_{0}$: μ = 15 而接受备择假设 $H_{A}$: μ < 15？

一个由 25 名此类美国女性组成的随机样本的 [Iron Intakes 数据](https://online.stat.psu.edu/stat501/assets/irondef.txt) 得到 *t* 统计量 -1.48。

如果我们想按 α = 0.05 的水平进行检验，应当使用哪个 *P* 值与 *t* 统计量比较？

[原课视频（官网嵌入）](https://www.youtube.com/embed/18UFXJujkzM)

## 求 F 临界值

如果你使用临界值方法进行基于 *F* 统计量的假设检验，可能需要求出 *F* 临界值。

1. 选择 **Calc** >> **Probability Distributions** >> **F**……
2. 单击标有 **Inverse cumulative probability** 的按钮。（忽略标有 **Noncentrality parameter** 的框，即保持默认值 0.0 不变。）
3. 在标有 **Numerator degrees of freedom** 的框中输入分子自由度的数值。
4. 在标有 **Denominator degrees of freedom** 的框中输入分母自由度的数值。
5. 单击标有 **Input Constant** 的按钮。在框中输入你想求对应 *F* 值的累积概率。
6. 选择 **OK**。该 *F* 值将出现在会话窗口中。

### 示例

加州大学洛杉矶分校（UCLA）的一些研究者开展了一项关于儿童发绀型心脏病的研究。他们在一个 21 名儿童的样本中，测量了儿童说出第一个词的年龄（*x*，单位：月）和 Gesell 适应性得分（*y*）。

是否有证据表明，说出第一个词的年龄与 Gesell 适应性得分之间存在关系？也就是说，在 0.05 水平下，我们是否应拒绝原假设 $H_{0}$: $\beta_{1}$ = 0，接受备择假设 $H_{A}$: $\beta_{1}$ ≠ 0？所得的 [Adaptive 数据](https://online.stat.psu.edu/stat501/assets/adaptive.txt) 给出方差分析 *F* 统计量 13.20。

[原课视频（官网嵌入）](https://www.youtube.com/embed/P553obp6_1I)

## 求基于 F 的 P 值

如果你使用 *P* 值方法进行基于 *F* 统计量的假设检验，可能需要求出 *P* 值。

1. 选择 **Calc** >> **Probability Distributions** >> **F** ……
2. 单击标有 **Cumulative probability** 的按钮。（将非中心参数保持为默认值 0。）
3. 在标有 **Numerator degrees of freedom** 的框中输入分子自由度的数值，并在标有 **Denominator degrees of freedom** 的框中输入分母自由度的数值。
4. 单击标有 **Input constant** 的按钮。在框中输入你的 *F* 统计量的值，以便求出相应的累积概率。
5. 选择 **OK**。累积概率将出现在会话窗口中。*P* 值等于 1 减去所报告的累积概率。

### 示例

[coolhearts.txt](https://online.stat.psu.edu/stat501/assets/coolhearts.txt) 数据集包含 32 只经历心脏病发作的兔子的下列数据：

- $y_{i}$ 是第 *i* 只兔子的梗死区域大小（单位：克）
- $x_{i1}$ 是第 *i* 只兔子的危险区域大小（单位：克）
- $x_{i2}$ = 1 表示第 *i* 只兔子早期冷却，0 表示未早期冷却
- $x_{i3}$ = 1 表示第 *i* 只兔子晚期冷却，0 表示未晚期冷却

可以证明，检验 $H_{0}$: $\beta_{2}$ = $\beta_{3}$ = 0 的偏 *F* 统计量为 8.59，其分子自由度为 2、分母自由度为 28。请据此求出基于 *F* 的 *P* 值，以便对该假设得出结论。

[原课视频（官网嵌入）](https://www.youtube.com/embed/-Zefi69yO4s)

## 生成随机正态分布数据

Minitab 可用于生成随机数据。在本例中，我们用 Minitab 创建一组服从正态分布的随机数据。

1. 选择 **Calc** >> **Random Data** >> **Normal**……
2. 在标有 **Generate … rows of data** 的框中，输入你希望生成的数据行数。
3. 在标有 **Store in Column(s):** 的框中，输入你希望 Minitab 存储这些数据的列名。
4. 在标有 **Mean:** 和 **Standard deviation:** 的框中，输入你所需正态分布的均值和标准差。默认是标准正态分布，均值为 0、标准差为 1。
5. 选择 **OK**。新数据将出现在工作表窗口中。

### 示例

[原课视频（官网嵌入）](https://www.youtube.com/embed/Fhc1-nYn-Wc)

## 获取样本相关系数

1. 选择 **Stat** >> **Basic statistics** >> **Correlation** ……
2. 指定你想计算相关系数的两个（或更多）变量。
    - Pearson 相关是默认方法。也可以选择 Spearman rho 方法。
3. 如果尚未勾选，就单击一次标有 **Display p-values** 的框，在其中打上勾。
4. 选择 **OK**。输出将出现在会话窗口中。

### 示例

对于年龄和性别相同的人，身高通常被认为是体重的良好预测变量。[htwtmales.txt](https://online.stat.psu.edu/stat501/assets/htwtmales.txt) 数据集包含 14 名 19 至 26 岁男性的样本的身高（*ht*，单位：厘米）和体重（*wt*，单位：千克）。

1. *ht* 与 *wt* 之间的样本相关系数是多少？
2. 是否有充分证据可以断定，*ht* 与 *wt* 之间的总体相关系数显著不为 0？

[原课视频（官网嵌入）](https://www.youtube.com/embed/Sd7x9ZITOkg)

## 进行基础回归分析

“基础回归分析”（basic regression analysis）命令输出：

- 估计的回归函数
- 估计系数表（Coef），其中还包括系数的标准误（SE Coef），以及用于检验参数是否不等于 0 的 *t* 统计量（T）和 *P* 值（P）
- 决定系数 $r^{2}$
- 方差分析表
- 异常观测值表

1. 选择 **Stat** >> **Regression** >> **Regression >> Fit Regression Model** …
2. 在标有 “**Response**” 的框中，指定所需的响应变量。
3. 在标有 “**Predictors**” 的框中，指定所需的预测变量。
4. 选择 **OK**。基础回归分析的输出将显示在会话窗口中。

### 示例

《体育画报》（*Sports Illustrated*）发表了一项研究的结果，该研究旨在确定职业高尔夫球手的推杆水平。[puttgolf.txt](https://online.stat.psu.edu/stat501/assets/puttgolf.txt) 数据集包含职业高尔夫球手在 15 场锦标赛中推杆的长度和推杆成功百分比的数据。数据集中只包含距球洞 2 至 20 英尺的推杆。

响应 *y* = *success* 与预测变量 *x* = *length* 之间是否存在显著的线性关系？

[原课视频（官网嵌入）](https://www.youtube.com/embed/XlfuLrso3mI)

## 进行线性回归分析

1. 选择 **Stat** >> **Regression** >> **Regression** >> **Fit Regression Model** ……
2. 指定响应和预测变量。
3. （用于生成标准残差图）在 **Graphs**……下，选择所需的残差图。
4. Minitab 会自动识别数据中的重复观测，并默认生成带纯误差的失拟检验。
5. 选择 **OK**。

接下来，在刚刚运行完这个回归后，回到主菜单：

1. （为得到预测区间）选择 **Stat** >> **Regression** >> **Regression** >> **Predict** ……
2. 指定响应。
3. 指定 *x* 的取值（“**Enter individual values**”），或指定包含多个 *x* 值的列名（“**Enter columns of values**”）。
4. 选择 **Options**……指定 **Confidence level**——默认值为 95%。选择 **OK**。
5. 选择 **OK**。输出将显示在会话窗口中。

### 过原点的回归

要拟合 RTO 模型，请在常规回归窗口中单击 **“Model”** ，并取消勾选 “Include the constant term in the model”。

### 示例

[iqsize.txt](https://online.stat.psu.edu/stat501/assets/iqsize.txt) 数据集包含 *n* = 38 名大学生的智商（*y* = *PIQ*）、脑部大小（$x_{1}$ = *Brain*）、身高（$x_{2}$ = *Height*）和体重（$x_{3}$ = *Weight*）数据。请以 *PIQ* 为响应，以 *Brain*、*Height* 和 *Weight* 为预测变量，拟合多元线性回归模型。拟合时，请求进行失拟检验。另外，在 95% 置信水平下，预测一名 *Brain* = 90、*Height* = 70 且 *Weight* = 150 的随机选取的大学生的 *PIQ*。

[原课视频（官网嵌入）](https://www.youtube.com/embed/-eGk5AgnhJc)

## 对总体均值 µ 进行 t 检验

1. 选择 **Stat** >> **Basic Statistics** >> **1 Sample t** ……
2. 如果尚未选择，使用下拉选项选择 “**Samples in columns**”。
3. 通过单击，或高亮选中后单击一次 “**Select**”，选择你想分析的变量，使其出现在标有 “**Samples in columns**” 的框中。
4. 在标有 “**Test mean**” 的框中，输入原假设下均值的假定值。
5. 选择 **Options**……（忽略标有 “**Confidence level**” 的框。）对于标有 “**Alternative**” 的框，使用下拉选项选择备择假设的方向（小于、不等于、大于）。
6. 选择 **OK**。
7. 选择 **OK**。输出将出现在会话窗口中。

### 示例

美国国家研究委员会目前建议，11 至 50 岁的女性每天摄入 15 毫克铁。一个由 25 名此类美国女性组成的随机样本的铁摄入量见数据集 [irondef.txt](https://online.stat.psu.edu/stat501/assets/irondef.txt)。是否有证据表明，美国女性总体平均摄入的铁少于建议的 15 毫克？也就是说，我们是否应拒绝原假设 $H_{0}$: μ = 15 而接受备择假设 $H_{A}$: μ < 15？请使用 Minitab 求出 μ 的 95% 置信区间，其中 μ 是总体中所有女性平均铁摄入量。

[原课视频（官网嵌入）](https://www.youtube.com/embed/F6_WtT01etY)

## 从列中有放回地随机抽取数据

从数据集中随机抽样，可以只分析数据的一个子集，而不必分析整个数据集。当你进行“有放回”随机抽样时，同一个数据点可以被多次选中。这样的抽样有助于确保被选中的数据点相互独立。

1. 选择 **Calc** >> **Random data** >> **Sample from columns**……
2. 在标有 “**From columns:** ” 的框中，指定你想抽取的数据点数。
3. 在 “**Sample … rows from columns**” 标签下较大的框中，指定要从哪些（两）列中抽样。
4. 在标有 “**Store samples in**……” 的框中，指定两个未使用的列，用来存储被选中的数据点。
5. 在标有 “**Sample with replacement**” 的框中选择（打勾）。
6. 选择 **OK**。随机抽取的数据点将出现在工作表中。

{{< reader-block "Note" "译者注" >}}
原源 AM-27 的步骤 2–3 对两个字段的用途描述疑似互换：按字段名与 Minitab 界面，**From columns** 用于指定来源列，**Sample … rows from columns**（当前界面作 **Number of rows to sample**）用于指定抽样行数。原步骤照录；实际操作请以所用 Minitab 版本的界面标签为准。
{{< /reader-block >}}

### 示例

《体育画报》（*Sports Illustrated*）发表了一项研究的结果，该研究旨在确定职业高尔夫球手的推杆水平。[puttgolf.txt](https://online.stat.psu.edu/stat501/assets/puttgolf.txt) 数据集包含职业高尔夫球手在 15 场锦标赛中推杆的长度和推杆成功百分比的数据。数据集中只包含距球洞 2 至 20 英尺的推杆。

请从该数据集中有放回地随机抽取 5 名高尔夫球手。

[原课视频（官网嵌入）](https://www.youtube.com/embed/GdWYPa8cfgo)

## 按变量取值拆分工作表

1. 选择 **Data** >> **Split Worksheet**……
2. 在标有 **By** variables 的框中，指定你希望据以拆分工作表的变量。
3. 选择 **OK**。基于原工作表的各个新工作表将出现。

### 示例

一家实验室检验了两种不同品牌（0、1）的卡车轮胎的每英里运行成本（*y* = *cost*）与巡航速度（*x* = *speed*）之间的关系。所得数据存储在 [tiretesting.txt](https://online.stat.psu.edu/stat501/assets/tiretesting.txt) 中（Neter、Kutner 等，1996，第 493 页）。请根据变量 *make* 的取值把工作表拆分为两个工作表。

[原课视频（官网嵌入）](https://www.youtube.com/embed/KkGF81RlgQY)

## 存储残差、杠杆值与影响度量

1. 选择 **Stat** >> **Regression** >> **Regression** >> **Fit Regression Model** ……
2. 指定响应和预测变量。
3. 选择 **Storage**……在 **Diagnostic Measures** 下，选择你想存储的残差类型（和/或影响度量）。选择 **OK**。
4. 选择 **OK**。所请求的残差（和/或影响度量）将存储在你的工作表中。

### 示例

[adaptive.txt](https://online.stat.psu.edu/stat501/assets/adaptive.txt) 数据集包含 *n* = 21 名发绀型心脏病儿童的 Gesell 适应性得分和年龄（单位：月）。在把响应 *y* = score 对预测变量 *x* = age 回归后，把所得的标准化残差存储到工作表中。

[原课视频（官网嵌入）](https://www.youtube.com/embed/B5SzRYce-PM)
