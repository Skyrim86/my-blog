## 概述

本课把第 3 课和第 4 课的方法推广到多元线性回归（multiple linear regression）的情境。因此，我们将集中使用多元线性回归模型来回答两个具体的研究问题，即：

- 对于给定的一组预测变量取值 $x_1, x_2 \dots$，平均响应（mean response）是多少？
- 对于给定的一组预测变量取值 $x_1, x_2 \dots$，响应的值可能是多少？

特别地，我们将学习如何计算和解释：

- 对于给定的一组预测变量取值 $x_1, x_2 \dots$，用于估计平均响应的置信区间（confidence interval）；
- 对于给定的一组预测变量取值 $x_1, x_2 \dots$，用于预测一个新响应的预测区间（prediction interval）。

如何评估一个模型？我们怎么知道所用的模型是好的？考虑这些问题的一种方法是，评估多元线性回归模型背后的假设在应用于所讨论的数据集时是否合理。由于这些假设涉及（总体的）预测误差，我们通过研究（样本的）估计误差，即残差（residuals），来完成这一评估。

### 学习目标

学完本课，你应该能够：

1. 区分估计平均响应（置信区间）与预测一个新观测值（预测区间）。
2. 理解影响平均响应置信区间宽度的各种因素。
3. 理解为什么新响应的预测区间比相应的平均响应置信区间更宽。
4. 知道预测区间的公式强烈依赖于误差项服从正态分布这一条件，而置信区间的公式在样本量较大时对这一条件的依赖程度没有那么高。
5. 知道可以使用本课的材料和方法来回答哪些类型的研究问题。
6. 理解为什么我们需要检查模型的假设。
7. 知道线性回归模型可能出哪些问题。
8. 知道如何使用残差对拟合值图发现模型的各种问题。
9. 知道如何使用残差对预测变量图发现模型的各种问题。
10. 知道如何使用残差对顺序图发现某一种相互依赖的误差项。
11. 知道如何使用正态概率图发现非正态的误差项。
12. 应用一些数值检验来评估模型假设。

## 7.1 平均响应的置信区间

本节关注的是平均响应 $\mu_Y$ 的置信区间，称为“*t* 区间”（*t*-interval）；此时预测变量的取值为 $\textbf{X}_{h}=(1, X_{h,1}, X_{h,2}, \dots, X_{h,p-1})^\textrm{T}.$ 用文字表述的一般公式一如既往：

**样本估计值 ±（*t* 乘数 × 标准误）**

首先，我们定义在 $\textbf{X}_{h}$ 处的拟合值的标准误（standard error of the fit）为：

$$\textrm{se}(\hat{y}_{h})=\sqrt{\textrm{MSE}(\textbf{X}_{h}^{\textrm{T}}(\textbf{X}^{\textrm{T}}\textbf{X})^{-1}\textbf{X}_{h})}.$$

而置信区间为：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-p)} \times \textrm{se}(\hat{y}_{h})$$

其中：

- $\hat{y}_h$ 是预测变量取值为 $\textbf{X}_{h}$ 时响应的“**拟合值**”或“**预测值**”。
- $t_{(1-\alpha/2, n-p)}$ 是“***t* 乘数**”（t-multiplier）。注意，*t* 乘数的自由度为 *n*−*p*，因为置信区间用到了均方误差（mean square error，*MSE*），而 *MSE* 的分母是 *n*−*p*。

好在不必自己套用公式来计算置信区间，Minitab 等统计软件会替我们完成这些繁琐的工作。下面是第 5 课中关于智商与身体特征的例子的 Minitab 输出（[IQ Size 数据](https://online.stat.psu.edu/stat501/Data_files/iqsize.txt)）；在该例中，我们以 PIQ（操作智商）为响应，以 Brain 和 Height 为预测变量拟合模型：

#### 设置

| New Obs | Brain | Height |
| --- | --- | --- |
| 1 | 90.0 | 70.0 |

#### 预测

| New Obs | Fit | SE Fit | 95% CI | 95% PI |
| --- | --- | --- | --- | --- |
| 1 | 105.64 | 3.65 | (98.24, 113.04) | (65.35, 145.93) |

这份输出告诉我们：

- 在标为“**设置**”（Settings）的部分，Minitab 给出了我们要求计算 $\mu_{Y}$ 的置信区间时所指定的 $\textbf{X}_{h}$ 值（脑部大小 = 90，身高 = 70）。
- 在标为“**预测**”（Prediction）的部分，Minitab 给出了一个 95% 置信区间。我们有 95% 的把握认为，所有脑部大小为 90、身高为 70 的大学生的平均操作智商（performance IQ）分数介于 98.24 与 113.04 之间。
- 在标为“**预测**”（Prediction）的部分，Minitab 还给出了预测值 $\hat{y}_h$（“**Fit**” = 105.64）、拟合值的标准误（“**SE Fit**” = 3.65），以及新响应的 95% 预测区间（我们将在下一节讨论）。

### 影响平均响应 μY 的 t 区间宽度的因素

和往常一样，利用这个公式可以研究哪些因素会影响 $\mu_{Y}$ 的置信区间的宽度。

- **随着均方误差（*MSE*）减小，区间的宽度也减小。** *MSE* 估计的是数据围绕未知的总体回归超平面自然波动的程度，因此，除了确保尽可能仔细地进行测量之外，我们对 *MSE* 几乎没有什么控制力。
- **降低置信水平时，*t* 乘数随之减小，因而区间的宽度也随之减小。** 实际应用中，我们不愿把置信水平设在 90% 以下。
- **增大样本量 *n* 时，区间的宽度会减小。** 我们对样本量有完全的掌控，唯一的限制是时间和经费。
- $\textbf{X}_{h}$ 越接近样本中预测变量取值的平均数，区间就越窄。

下面用我们的 IQ 例子来看看最后这一论断的实际表现：

#### 设置

| New Obs | Brain | Height |
| --- | --- | --- |
| 1 | 79.0 | 62.0 |

#### 预测

| New Obs | Fit | SE Fit | 95% CI | 95% PI |
| --- | --- | --- | --- | --- |
| 1 | 104.81 | 6.60 | (91.42, 118.20) | (63.00, 146.62) |

我们之前计算的第一个置信区间的宽度（113.04 − 98.24 = 14.80）小于这个新区间的宽度（118.20 − 91.42 = 26.78），因为与 79 和 62 相比，90 和 70 离样本均值（90.7 和 68.4）近得多。

### 什么时候可以使用 μY 的置信区间公式？

- 当 $\textbf{X}_{h}$ 位于“**模型的适用范围**”（scope of the model）内时。但要注意，$\textbf{X}_{h}$ 不必是数据集中实际出现过的观测。
- 当“LINE”条件——线性（linearity）、误差独立（independent errors）、误差服从正态分布（normal errors）、误差方差相等（equal error variances）——得到满足时。即使误差项只是近似服从正态分布，这个公式也适用。而且，如果样本量很大，误差项甚至可以在相当大的程度上偏离正态分布。

## 7.2 新响应的预测区间

本节关注的是预测变量取值为 $\textbf{X}_{h}=(1, X_{h,1}, X_{h,2}, \dots, X_{h,p-1})^\textrm{T}.$ 时，新响应 $y_{new}$ 的预测区间。同样，我们直接来学习预测区间的公式。用文字表述的一般公式一如既往：

**样本估计值 ±（*t* 乘数 × 标准误）**

用记号表示的公式为：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-p)} \times \sqrt{MSE + (\textrm{se}(\hat{y}_{h}))^2}$$

其中：

- $\hat{y}_h$ 是预测变量取值为 $\textbf{X}_{h}$ 时响应的“**拟合值**”或“**预测值**”。
- $t_{(1-\alpha/2, n-p)}$ 是“***t* 乘数**”。再次注意，*t* 乘数的自由度为 *n*−*p*，因为预测区间用到了均方误差（*MSE*），而 *MSE* 的分母是 *n*−*p*。
- $\sqrt{MSE + (\textrm{se}(\hat{y}_{h}))^2}$ 是“**预测标准误**”（standard error of the prediction），它与估计 $\mu_{Y}$ 时的“拟合值的标准误”非常相似。预测标准误只是在拟合值的标准误中多了一个 *MSE* 项，而拟合值的标准误没有这一项。（稍后会进一步说明。）

再次说明，我们不会用公式来计算预测区间，而是让 Minitab 等统计软件为我们完成计算。来看看 IQ 例子（[IQ Size 数据](https://online.stat.psu.edu/stat501/Data_files/iqsize.txt)）的预测区间：

#### 设置

| New Obs | Brain | Height |
| --- | --- | --- |
| 1 | 90.0 | 70.0 |

#### 预测

| New Obs | Fit | SE Fit | 95% CI | 95% PI |
| --- | --- | --- | --- | --- |
| 1 | 105.64 | 3.65 | (98.24, 113.04) | (65.35, 145.93) |

这份输出给出了脑部大小为 90、身高为 70 的一名大学生的 95% 预测区间。我们有 95% 的把握认为，一名脑部大小为 90、身高为 70 的大学生的操作智商分数将介于 65.35 与 145.93 之间。

### 什么时候可以使用 y_new 的预测区间公式？

这些要求与置信区间的要求相似，但稍微更严格一些。满足以下条件时可以使用：

- 当 $\textbf{X}_{h}$ 位于“模型的适用范围”内时。同样，$\textbf{X}_{h}$ 不必是数据集中实际出现过的观测。
- 当“LINE”条件——线性、误差独立、误差服从正态分布、误差方差相等——得到满足时。与置信区间的公式不同，预测区间的公式**强烈**依赖于误差项服从正态分布这一条件。

### 理解两个公式之间的差别

在讨论 $\mu_{Y}$ 的置信区间时，我们已经利用公式研究了哪些因素会影响置信区间的宽度。没有必要再重复一次。由于两个公式非常相似，影响预测区间宽度的因素与影响置信区间宽度的因素完全相同。

不过，我们来看看新响应 $y_{new}$ 的预测区间公式：

$$\hat{y}_h \pm t_{(\alpha/2, n-p)} \times \sqrt{MSE + (\textrm{se}(\hat{y}_{h}))^2}$$

与 $\mu_{Y}$ 的置信区间公式：

$$\hat{y}_h \pm t_{(\alpha/2, n-p)} \times \textrm{se}(\hat{y}_{h})$$

相比如何。

{{< reader-block "Note" "译者注" >}}
原文这里用于比较的两个公式把 *t* 乘数写成 $t_{(\alpha/2, n-p)}$，而本节前面和 7.1 节的公式均写作 $t_{(1-\alpha/2, n-p)}$。按置信水平 $1-\alpha$ 的 *t* 区间的通常定义，这里应取 $t_{(1-\alpha/2, n-p)}$，比较公式中漏掉了“$1-$”。译文保留原式，仅在此说明。
{{< /reader-block >}}

观察到，两个公式唯一的差别在于：$y_{new}$ 的预测标准误比 $\mu_{Y}$ 的拟合值的标准误多了一个 *MSE* 项，而 $\mu_{Y}$ 的拟合值的标准误中没有这一项。如果你不明白为什么这样有道理，请重读第 3 课 3.3 节“新响应的预测区间”中关于简单线性回归情境的讨论。

两个公式之间的差别有哪些实际含义？

- 由于预测区间多了一个 *MSE* 项，在 $\textbf{X}_{h}$ 处 $\mu_{Y}$ 的 $\left(1-\alpha \right)100\%$ 置信区间总是比 $\textbf{X}_{h}$ 处 $y_{new}$ 的相应 $(1-\alpha)100\%$ 预测区间窄。
- 通过在预测变量取值的样本均值处计算区间并增大样本量 *n*，置信区间的标准误可以趋近于 0。由于预测区间多了一个 *MSE* 项，预测区间的标准误无法接近 0。

[视频 7.1：置信区间与预测区间的比较](https://www.youtube.com/embed/mjVnLi9oxEM)

## 7.3 多元线性回归模型假设

构成多元线性回归模型的四个条件（“**LINE**”）把简单线性回归模型的条件推广到存在多个预测变量的情形：

- [L]**线性函数**：对每一组预测变量取值 $(x_{1i}, x_{2i}, \dots)$，响应的均值 $\mathrm{E}(Y_i),$ 是这些预测变量的线性函数。
- [I]**独立**：误差 $\epsilon_{i},$ 相互独立。
- [N]**服从正态分布**：对每一组预测变量取值 $(x_{1i}, x_{2i}, \dots)$，误差 $\epsilon_{i},$ 服从正态分布。
- [E]**方差相等**：对每一组预测变量取值 $x_i,$ 误差 $\epsilon_{i},$ 具有相等的方差（记为 $\sigma^{2}$）。

对第一个（线性）条件的一种等价理解是：对每一组预测变量取值 $(x_{1i},x_{2i},\dots),$ 误差 $\epsilon_i,$ 的均值为**零**。描述全部四个假设的另一种方式是：误差 $\epsilon_i,$ 是均值为零、方差恒定为 $\sigma^2.$ 的独立正态随机变量。

与简单线性回归一样，对于应用于某个样本数据集的多元线性回归模型，我们可以通过观察估计误差——即残差 $e_i = y_i-\hat{y}_i.$——来评估这些条件是否似乎成立。

## 7.4 评估模型假设

我们可以用第 4 课学到的所有方法来评估多元线性回归模型的假设：

- 创建一幅散点图，纵轴为残差 $e_i,$ 横轴为拟合值 $\hat{y}_i,$ 并目测评估：
    - 当我们从左向右扫视图形时，残差的（纵向）平均值是否始终接近 0（这验证了“L”条件）；
    - 当我们从左向右扫视图形时，残差的（纵向）离散程度是否大致保持恒定（这验证了“E”条件）；
    - 是否没有过度游离的离群值（我们将在第 11 课更详细地探讨这一点）；
    - 违反这三项中的任何一项，都可能需要根据违反的严重程度采取补救措施（例如变换一个或多个预测变量和/或响应变量）；我们将在第 9 课更详细地探讨这一点。
- 如果数据观测是按时间（或空间）顺序收集的，则创建一幅散点图，纵轴为残差 $e_i,$ 横轴为时间（或空间）顺序，并目测评估是否存在系统性的非随机模式（这验证了“I”条件）。
    - 违反该条件可能提示需要时间序列模型（见可选专题）。
- 创建一系列散点图，纵轴为残差 $e_i,$ 横轴分别为模型中的每个预测变量，并目测评估：
    - 当我们从左向右扫视图形时，残差的（纵向）平均值是否始终接近 0（这验证了“L”条件）；
    - 当我们从左向右扫视图形时，残差的（纵向）离散程度是否大致保持恒定（这验证了“E”条件）；
    - 对至少一个残差图违反上述任一情况，可能提示需要对一个或多个预测变量和/或响应变量做变换（同样，我们将在第 9 课更详细地探讨这一点）。
- 创建残差 $e_i$ 的直方图、箱线图和/或正态概率图，以检查是否近似服从正态分布（“N”条件）。（在这些图形中，正态概率图通常是最有效的。）
- 创建一系列散点图，纵轴为残差 $e_i,$ 横轴分别为模型中尚未纳入的每个可用预测变量，并目测评估：
    - 图中是否没有很强的线性趋势或简单的非线性趋势；
    - 违反该条件可能说明所讨论的预测变量（或该预测变量的某个变换）可能有助于加入模型。
    - 有时在残差图的横轴上绘制预测变量的函数也会有帮助，例如由一个定量预测变量乘以另一个定量预测变量所构成的交互项。所得图形中若存在很强的线性趋势或简单的非线性趋势，可能说明横轴上所绘制的变量可能有助于加入模型。

{{< reader-block "Note" "译者注" >}}
原文 7.4 节有几处行文笔误：列表中的“visual assess”应为“visually assess”；“Lesson 11.”和“Lesson 9.”之后缺右括号；例 7.1 标题中“the the”重复；7.3 节列表项“predictors..”句点重复。译文按原意表达，不涉及数学内容或结论的改动。
{{< /reader-block >}}

**例 7.1（评估 IQ Size 数据的假设）** 如你所见，全面检验多元线性回归模型的假设绝非易事！但检查得越彻底，我们对模型就越有信心。为了说明这一点，让我们对第 5 课中关于智商与身体特征的例子（[IQ Size 数据](https://online.stat.psu.edu/stat501/Data_files/iqsize.txt)）进行残差分析；在该例中，我们以 PIQ 为响应，以 Brain 和 Height 为预测变量拟合了模型：

- 首先，下面是一幅残差图，纵轴为残差 $e_i,$ 横轴为拟合值 $\hat{y}_i$：

    {{< reader-figure src="stat501-l07-fig-iqsizefittedvalues-1.png" alt="图 7.1：残差对拟合值图（响应为 PIQ）" caption="图 7.1：残差对拟合值图（响应为 PIQ）" >}}

    当我们从左向右扫视图形时，残差的平均值始终接近 0，残差的变异看起来大致恒定，而且没有过度游离的离群值（也许残差约为 50 的那个观测算一个例外，它可能值得进一步调查，但不必过于担心）。注意，图中右侧拟合值接近 140 的两个观测对于模型假设来说并无可虑之处。如果我们因为残差在图右侧看起来变异较小而担心，那就是在过度解读这幅图了（在这片区域，总共 38 个点中只有 2 个点落在右侧，因此关于该区域残差变异性的信息很少）。

- 该数据集中没有时间（或空间）变量，因此我们接下来考虑的图是一幅散点图，纵轴为残差 $e_i,$ 横轴为模型中的一个预测变量 *Brain*：

    {{< reader-figure src="stat501-l07-fig-iqsizeresidvsbrain-1.png" alt="图 7.2：残差对 Brain 的图" caption="图 7.2：残差对 Brain 的图" >}}

    同样，当我们从左向右扫视图形时，残差的平均值始终接近 0，残差的变异看起来大致恒定，而且没有过度游离的离群值。此外，图中没有很强的非线性趋势，因而并不提示需要对模型中的 PIQ 或 Brain 进行变换。

- 下一个图是一幅散点图，纵轴为残差 $e_i,$ 横轴为模型中的另一个预测变量 *Height*：

    {{< reader-figure src="stat501-l07-fig-iqsizeresidvsht-1.png" alt="图 7.3：残差对 Height 的图" caption="图 7.3：残差对 Height 的图" >}}

    同样，当我们从左向右扫视图形时，残差的平均值始终接近 0，残差的变异看起来大致恒定，而且没有过度游离的离群值。此外，图中没有很强的非线性趋势，因而并不提示需要对模型中的 PIQ 或 Height 进行变换。

- 接下来考虑的图是残差的直方图：

    {{< reader-figure src="stat501-l07-fig-iqsizehistogram-1.png" alt="图 7.4：残差直方图" caption="图 7.4：残差直方图" >}}

    尽管它没有理想的钟形外观，但考虑到样本量很小，几乎没有迹象表明违反正态性假设。

- 由于直方图的外观可能强烈受到分组区间选择的影响，为了确认这一点，我们还可以查看残差的正态概率图：

    {{< reader-figure src="stat501-l07-fig-iqsizeqqnorm-1.png" alt="图 7.5：残差的正态 QQ 图" caption="图 7.5：残差的正态 QQ 图" >}}

    同样，由于样本量很小，几乎没有迹象表明违反正态性假设。

- 本例中我们要考虑的最后一幅图是一幅散点图，纵轴为残差 $e_i,$ 横轴为唯一未被纳入模型的预测变量 *Weight*：

    {{< reader-figure src="stat501-l07-fig-iqsizeresidvsweight-1.png" alt="图 7.6：残差对 Weight 的图" caption="图 7.6：残差对 Weight 的图" >}}

    由于图中没有很强的线性趋势或简单的非线性趋势，并没有什么迹象表明把 Weight 加入模型会有用。不要被图中表面上的“上—下—上—下—上”模式冲昏头脑。这种“趋势”远远没有强到足以支持把 Weight 的某个复杂函数加入模型——记住，我们的样本量只有 38，而要加入 Weight 的五次多项式，至少得用掉 5 个自由度。这样做最终只会对样本数据过拟合，得到一个过度复杂的模型，而对新观测的预测效果很差。

从这个例子中要领会的一个关键思想是：如果你盯着完全随机的点的散点图看足够久，即使根本不存在模式，你也会开始看出模式来！残差分析应当彻底而仔细，但不要对每一处细微的异常过度解读。多元线性回归模型的严重问题通常会在一个或多个残差图中相当清楚地显露出来。如果某幅残差图看起来“大体没问题”，那么它很可能确实没问题。

[视频 7.2：残差分析](https://www.youtube.com/embed/l5XZB6CdgRg)

## 7.5 误差正态性的检验

为了补充刚才讨论的、用于评估残差正态性的图形方法，我们可以进行假设检验（hypothesis test），其原假设（null hypothesis）是误差服从正态分布。得到较大的 *P* 值，因而未能拒绝这一原假设，是一个好结果。它意味着可以合理地假定误差服从正态分布。通常，评估适当的残差图就足以诊断对正态性的偏离。不过，有时可能要求以更严格、更正式的方式量化正态性。因此，本节讨论几种常见的正态性检验程序（这类程序有很多）。对于下面讨论的每个检验，正式的假设检验都写为：

$$\begin{align*} \nonumber H_{0}&\colon \textrm{the errors follow a normal distribution} \\ \nonumber H_{A}&\colon \textrm{the errors do not follow a normal distribution}. \end{align*}$$

也就是说，原假设 $H_0$ 为误差服从正态分布，备择假设 $H_A$ 为误差不服从正态分布。

假设检验通常是为了拒绝原假设而构造的，但在这里，我们实际上希望未能拒绝原假设，因为这意味着误差服从正态分布。

### Anderson-Darling 检验

**Anderson-Darling 检验**（Anderson-Darling Test）度量一条拟合直线（基于所选分布）与一个非参数阶跃函数（基于图上各点）之间的面积。该检验统计量（test statistic）是一个平方距离，在分布的两尾被赋予更大的权重。Anderson-Darling 值越小，说明该分布对数据的拟合越好。检验统计量由下式给出：

$$\begin{equation*} A^{2}=-n-\sum_{i=1}^{n}\frac{2i-1}{n}(\log \textrm{F}(e_{i})+\log (1-\textrm{F}(e_{n+1-i}))), \end{equation*}$$

其中 $\textrm{F}(\cdot)$ 是正态分布的累积分布函数（cumulative distribution function）。将该检验统计量与正态分布给出的临界值进行比较，以确定 *P* 值。

{{< reader-block "Note" "译者注" >}}
原文“正态分布给出的临界值”措辞容易误解：这里应当与 Anderson-Darling 检验统计量在原假设下的专用临界值（或软件报告的专用 P 值）比较，而不是与标准正态分布的分位数比较。下文的软件 P 值 0.686 与专用零分布一致。
{{< /reader-block >}}

Anderson-Darling 检验可在部分统计软件中使用。为了说明这一点，下面是第 5 课关于智商与身体特征例子的统计软件输出（[IQ Size 数据](https://online.stat.psu.edu/stat501/Data_files/iqsize.txt)）；在该例中，我们以 PIQ 为响应，以 Brain 和 Height 为预测变量拟合模型：

{{< reader-figure src="stat501-l07-fig-iqsizeqqnorm2-1.png" alt="图 7.7：残差的正态概率图" caption="图 7.7：残差的正态概率图" >}}

由于 Anderson-Darling 检验统计量为 0.262，相应的 *P* 值为 0.686，我们未能拒绝原假设，并得出结论：可以合理地假定误差服从正态分布。

[视频 7.3：正态性检验](https://www.youtube.com/embed/pGgyrMaWL9g)

### Shapiro-Wilk 检验

**Shapiro-Wilk 检验**（Shapiro-Wilk Test）使用检验统计量

$$\begin{equation*} W=\dfrac{\biggl(\sum_{i=1}^{n}a_{i}e_{(i)}\biggr)^{2}}{\sum_{i=1}^{n}(e_{i}-\bar{e})^{2}}, \end{equation*}$$

其中 $e_{i}$ 对应误差项中第 $i^{th}$ 大的值，而 $a_i$ 值是利用 $e_{i}$ 的均值、方差和协方差计算得到的。将 W 与该统计量分布的列表值进行比较。W 值较小时会导致拒绝原假设。

{{< reader-block "Note" "译者注" >}}
原文此处把 $e_{(i)}$ 说成误差项的“第 $i$ 大”值。Shapiro-Wilk 统计量的通行定义通常把 $e_{(1)}\le\cdots\le e_{(n)}$ 作为升序的次序统计量，并配套相应的系数 $a_i$。译文保留原文的“第 $i$ 大”表述；该措辞与通行定义的方向相反，但公式形式不变。用通常的系数 $a_i$ 和标准临界值表时，宜按升序的 $e_{(1)}\le\cdots\le e_{(n)}$ 理解。
{{< /reader-block >}}

Shapiro-Wilk 检验可在部分统计软件中使用。对于以 PIQ 为响应、Brain 和 Height 为预测变量的智商与身体特征模型，检验统计量的值为 0.976，相应的 *P* 值为 0.576，由此得到与 Anderson-Darling 检验相同的结论。

### Ryan-Joiner 检验

**Ryan-Joiner 检验**（Ryan-Joiner Test）是 Shapiro-Wilk 检验的一种更简单的替代方法。检验统计量实际上是一个相关系数，由下式计算：

$$\begin{equation*} R_{p}=\dfrac{\sum_{i=1}^{n}e_{(i)}z_{(i)}}{\sqrt{s^{2}(n-1)\sum_{i=1}^{n}z_{(i)}^2}}, \end{equation*}$$

其中 $z_{(i)}$ 值是对应的 $e_{(i)}$ 值的 z 分数值（即正态值），$s^{2}$ 是样本方差。$R_{p}$ 的值越接近 1，说明误差越接近正态分布。

Ryan-Joiner 检验可在部分统计软件中使用。对于以 PIQ 为响应、Brain 和 Height 为预测变量的智商与身体特征模型，检验统计量的值为 0.988，相应的 *P* 值 > 0.1，由此得到与 Anderson-Darling 检验相同的结论。

### Kolmogorov-Smirnov 检验

**Kolmogorov-Smirnov 检验**（Kolmogorov-Smirnov Test；又称 **Lilliefors 检验**，Lilliefors Test）将样本数据的经验累积分布函数（empirical cumulative distribution function）与假定数据服从正态分布时所预期的分布进行比较。如果观测到的差异足够大，该检验就会拒绝总体服从正态分布的原假设。检验统计量由下式给出：

$$\begin{equation*} D=\max(D^{+},D^{-}), \end{equation*}$$

其中

$$\begin{align*} D^{+}&=\max_{i}(i/n-\textrm{F}(e_{(i)}))\\ D^{-}&=\max_{i}(\textrm{F}(e_{(i)})-(i-1)/n), \end{align*}$$

将该检验统计量与正态分布给出的临界值进行比较，以确定 *P* 值。

{{< reader-block "Note" "译者注" >}}
原文此处同样说“正态分布给出的临界值”。当正态分布的均值和方差由样本估计时，Kolmogorov-Smirnov 统计量的零分布是 Lilliefors 分布；应使用 Lilliefors 专用临界值或软件 P 值（下文为 0.490），不能直接套用普通 K-S 临界值或标准正态分位数。
{{< /reader-block >}}

Kolmogorov-Smirnov 检验可在部分统计软件中使用。对于以 PIQ 为响应、Brain 和 Height 为预测变量的智商与身体特征模型，检验统计量的值为 0.097，相应的 *P* 值为 0.490，由此得到与 Anderson-Darling 检验相同的结论。

## 7.6 误差方差恒定的检验

可以对残差进行多种检验，以判断回归误差是否具有恒定方差。通常，对残差对拟合值图进行“目视”解读就足够了。不过，我们讨论的这些检验可以为分析提供一层额外的依据。注意，下面的一些程序要求你把残差划分为一定数量的组，比如 $g\geq 2$ 个大小分别为 $n_{1},\ldots,n_{g}$ 的组，使得 $\sum_{i=1}^{g}n_{i}=n.$ 对于这些程序，第 $i$ 组的样本方差由下式给出：

$$\begin{equation*} s_{i}^{2}=\dfrac{\sum_{j=1}^{n_{i}}(e_{i,j}-\bar{e}_{i,\cdot})^{2}}{n_{i}-1} \end{equation*}$$

其中 $e_{i,j}$ 是第 $i$ 组中的第 $j^{\textrm{th}}$ 个残差。此外，合并方差（pooled variance）由下式给出：

$$\begin{equation*} s_{p}^{2}=\dfrac{\sum_{i=1}^{g}(n_{i}-1)s_{i}^{2}}{n-g} \end{equation*}$$

### F 检验

假设我们把观测的残差划分为两组：一组由预测变量取值最低的观测所对应的残差构成，另一组由预测变量取值最高的观测所对应的残差构成。把这两组视为（潜在地）可能代表两个不同的总体，我们就可以检验：

$$\begin{align*} \nonumber H_{0}&\colon \sigma_{1}^{2}=\sigma_{2}^{2} \\ \nonumber H_{A}&\colon \sigma_{1}^{2}\neq\sigma_{2}^{2} \end{align*}$$

使用 F 统计量 $F^{*}=s_{1}^{2}/s_{2}^{2}.$ 该检验统计量服从 $F_{n_{1}-1,n_{2}-1}$ 分布，因此，如果 $F^{*}\geq F_{n_{1}-1,n_{2}-1;1-\alpha},$ 则拒绝原假设，并得出结论：有统计学上显著的证据表明方差不恒定。

{{< reader-block "Note" "译者注" >}}
正文写出双侧备择假设 $\sigma_{1}^{2}\ne\sigma_{2}^{2}$，但只列出上尾拒绝规则 $F^{*}\geq F_{n_{1}-1,n_{2}-1;1-\alpha}$，它只覆盖分子方差较大的方向。若按双侧备择进行检验，应使用 $\alpha/2$ 的临界值并相应考虑下尾（或采用软件的双侧 P 值）。原公式与说明照录。
{{< /reader-block >}}

### 修正的 Levene 检验

另一种检验方差非恒定的方法是**修正的 Levene 检验**（modified Levene test，有时也称为 **Brown-Forsythe 检验**，Brown-Forsythe test）。该检验不要求误差项来自正态分布，因此是一种非参数检验。该检验的构造方式是把残差按照残差图横轴上那个量的取值分成 g 组。通常建议每组至少有 25 个观测，并且通常使用 g=2 组。

首先，令第 1 组由预测变量取值最低的 $n_{1}$ 个值所对应的残差构成；然后，令第 2 组由预测变量取值最高的 $n_{2}$ 个值所对应的残差构成（因此 $n_{1}+n_{2}=n$）。目标是进行如下假设检验：

$$\begin{align*} \nonumber H_{0}&\colon \textrm{the variance is constant} \\ \nonumber H_{A}&\colon \textrm{the variance is not constant} \end{align*}$$

也就是说，原假设为方差恒定，备择假设为方差不恒定。

与上一节讨论的正态性检验一样，我们希望未能拒绝原假设，因为这意味着方差恒定。上述检验的统计量计算如下：

- $d_{i,j}=|e_{i,j}-\tilde{e}_{i,\cdot}|,$ 其中 $\tilde{e}_{i,\cdot}$ 是第 $i^{\textrm{th}}$ 组残差的中位数
- $s_{L}=\sqrt{\dfrac{\sum_{j=1}^{n_{1}}(d_{1,j}-\bar{d}_{1})^{2}+\sum_{j=1}^{n_{2}}(d_{2,j}-\bar{d}_{2})^{2}}{n_{1}+n_{2}-2}}$
- $L=\dfrac{\bar{d}_{1}-\bar{d}_{2}}{s_{L}\sqrt{\frac{1}{n_{1}}+\frac{1}{n_{2}}}}$

$L$ 近似服从 $t_{n_{1}+n_{2}-2}$ 分布；或者（等价地），$L^2$ 近似服从 $F_{1,n_{1}+n_{2}-2}$ 分布。

为了说明这一点，考虑 Kutner、Nachtsheim 和 Neter 所著 *Applied Linear Regression Models*（第 4 版）第 19 页上描述的 [Toluca 公司数据集](https://online.stat.psu.edu/stat501/Data_files/toluca.txt)。我们拟合一个简单线性回归模型，预测变量为 LotSize（一次生产批次中冰箱部件的数量），响应变量为 WorkHours（生产一批冰箱部件所需的劳动小时数）。将 13 个最小的批量放入第一组、其余 12 个批量放入第二组，应用修正的 Levene 检验，得到以下结果：

- $\tilde{e}_1=-19.87596$ 和 $\tilde{e}_2=-2.68404$
- $\bar{d}_1=44.81507$ 和 $\bar{d}_2=28.45034$
- $\sum{(d_1-\bar{d}_1)^2}=12566.61$ 和 $\sum{(d_2-\bar{d}_2)^2}=9610.287$
- $s_L = \sqrt{(12566.61+9610.287)/23} = 31.05178$
- $L = (44.81507-28.40534)/(31.05178\sqrt{(1/13+1/12)}) = 1.31648$ 且 $L^2=1.7331$
- $t_{23}$ 分布中 1.31648 左侧的概率面积为 0.8995，这意味着检验的 *P* 值为 $2(1-0.8995) = 0.201,$ 即没有证据表明误差具有非恒定方差。

{{< reader-block "Note" "译者注" >}}
原文这里在 $L$ 的计算式中使用 28.40534，而上一条已给出 $\bar{d}_2=28.45034$；同一数字在下方 Minitab 帮助中也写作 28.4053。按 $\bar{d}_2=28.45034$ 复算，得 $L=1.31648$、$L^2=1.7331$、双侧 *P* 值约为 0.201，与原文所列结果一致；若直接代入 28.40534，则 $L\approx1.3201$。可见计算式中的 28.40534 系小数点后数字颠倒的笔误。译文保留原式，并在此说明。
{{< /reader-block >}}

### Breusch-Pagan 检验

**Breusch-Pagan 检验**（Breusch-Pagan test，也称 **Cook-Weisberg 得分检验**，Cook-Weisberg score test）是修正的 Levene 检验的一种替代方法。修正的 Levene 检验是非参数检验，而 Breusch-Pagan 检验假定误差项服从正态分布，且 $\mathrm{E}(\epsilon_{i})=0$、$\mathrm{Var}(\epsilon_{i})=\sigma^{2}_{i}$（即方差非恒定）。$\sigma_{i}^{2}$ 的值按如下方式依赖于横轴上的量（$X_{i}$）的取值：

$$\begin{equation*} \log\sigma_{i}^{2}=\gamma_{0}+\gamma_{1}X_{i} \end{equation*}$$

我们感兴趣的是检验方差恒定的原假设与方差非恒定的备择假设。具体来说，该假设检验表述为：

$$\begin{align*} \nonumber H_{0}&\colon \gamma_{1}=0 \\ \nonumber H_{A}&\colon \gamma_{1}\ne 0 \end{align*}$$

该检验的做法是先对平方残差关于预测变量做回归（即把 $e_{i}^2$ 对 $X_{i}$ 回归）。由该分析得到的平方和记为 $\textrm{SSR}^{*},$ 它度量误差项对预测变量的依赖程度。检验统计量由下式给出：

$$\begin{equation*} X^{2*}=\dfrac{\textrm{SSR}^{*}/2}{(\textrm{SSE}/n)^{2}} \end{equation*}$$

其中 SSE 来自响应关于该预测变量的回归分析。该检验的 *P* 值通过自由度为 1 的 $\chi^{2}$ 分布（记作 $\chi^{2}_{1}$）求得。

为了说明这一点，考虑上面 Toluca 公司的例子：

- $SSE=54825$
- $SSR^*=7896142$
- $X^{2*} = (7896142/2) / (54825/25)^2 = 0.8209$
- $\chi^{2}_{1}$ 分布中 0.8209 左侧的概率面积为 0.635，这意味着检验的 *P* 值为 $1-0.635 = 0.365,$ 即没有证据表明误差具有非恒定方差。

当方差是 q > 1 个预测变量的函数时，SSR$^{*}$ 来自平方残差对这些预测变量的多元回归，此时 $\chi^{2}$ 分布的自由度为 q。

[视频 7.4：等方差检验](https://www.youtube.com/embed/j-u4w137px4)

### Bartlett 检验

Bartlett 检验是另一种可用于检验方差恒定的检验。其目标同样是进行如下假设检验：

$$\begin{align*}
H_{0} &\colon \textrm{the variance is constant} \\
H_{A} &\colon \textrm{the variance is not constant}
\end{align*}$$

也就是说，原假设为方差恒定，备择假设为方差不恒定。

Bartlett 检验对正态性假设高度敏感，因此，如果残差看起来不服从正态分布（即使经过变换），就不应使用该检验。此时，Levene 检验是 Bartlett 检验的替代方法，它对偏离正态性的敏感程度较低。

该检验的做法与 Levene 检验相似。把残差划分为 g 组后，可以构造如下检验统计量：

$$\begin{equation*} B=\dfrac{(n-g)\ln s_{p}^{2}-\sum_{i=1}^{g}(n_{i}-1)\ln s_{i}^{2}}{1+\biggl(\dfrac{1}{3(g-1)}\biggl((\sum_{i=1}^{g}\dfrac{1}{n_{i}-1})-\dfrac{1}{n-g}\biggr)\biggr)} \end{equation*}$$

检验统计量 B 服从 $\chi^{2}_{g-1}$ 分布，因此，如果 $B\geq \chi^{2}_{g-1;1-\alpha},$ 则拒绝原假设，并得出结论：有统计学上显著的证据表明方差不恒定。

## 7.7 数据变换

数据变换（data transformation）在回归中用于描述弯曲（曲率），有时也可用于纠正多元线性回归模型中对假设的违反（特别是“L”和“E”假设）。我们将在第 9 课更详细地回到这个主题。

## 软件帮助 7

下面涵盖本课各程序的 Minitab 与 R 命令。

### Minitab 帮助 7：多元线性回归的估计、预测与模型假设

#### IQ 与身体特征（置信区间和预测区间）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，响应为 PIQ，预测变量为 Brain 和 Height。
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)。

#### IQ 与身体特征（残差图和正态性检验）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，响应为 PIQ，预测变量为 Brain 和 Height。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，选择“残差对拟合值”（使用普通残差）。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，并在“残差对变量”框中指定 Brain、Height 和 Weight（使用普通残差）。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，并选择“残差的直方图”（使用普通残差）。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，并选择“残差的正态概率图”（使用普通残差）。
- [执行回归误差正态性检验](https://online.stat.psu.edu/stat501/Minitab_procedures.html#conduct-regression-error-normality-tests)，并选择：
    - Anderson-Darling
    - Ryan-Joiner（与 Shapiro-Wilk 类似）
    - Kolmogorov-Smirnov（Lilliefors）

#### Toluca 冰箱部件（误差方差恒定的检验）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，响应为 WorkHours，预测变量为 LotSize，并存储残差 RESI。
- 修正的 Levene 检验（Brown-Forsythe）：
    - 选择 `Data > Code > To Text`，为“Code values in the following columns”选择 LotSize，为“Method”选择“Code ranges of values”，为第一个下端点输入“20”，为第一个上端点输入“70”，为第一个编码值输入“1”，为第二个下端点输入“80”，为第二个上端点输入“120”，为第二个编码值输入“2”，为“Endpoints to include”选择“Both endpoints”，然后单击 OK。
    - 选择 `Stat > Basic Statistics > Store Descriptive Statistics`，为“Variables”选择 RESI，为“By variables”选择 ‘Coded LotSize’，单击“Statistics”，选择“Median”，然后单击 OK。这将计算出 $\tilde{e}_1=-19.876$ 和 $\tilde{e}_2=-2.684.$
    - 选择 `Calc > Calculator`，为“Store result in variable”输入“d”，为“Expression”输入 `abs(‘RESI’-IF(‘Coded LotSize’=”1”,-19.876,-2.684))`，然后单击 OK。这将计算出 $d_{1}$ 和 $d_{2}$。
    - 选择 `Stat > Basic Statistics > Store Descriptive Statistics`，为“Variables”选择 d，为“By variables”选择 ‘Coded LotSize’，单击“Statistics”，选择“Mean”，然后单击 OK。这将计算出 $\bar{d}_1=44.8151$ 和 $\bar{d}_2=28.4503.$
    - 选择 `Calc > Calculator`，为“Store result in variable”输入“devsq”，为“Expression”输入 `(d-IF(‘Coded LotSize’=”1”,44.8151,28.4503))^2`，然后单击 OK。这将计算出 $(d_1-\bar{d}_1)^2$ 和 $(d_2-\bar{d}_2)^2.$
    - 选择 `Stat > Basic Statistics > Store Descriptive Statistics`，为“Variables”选择 devsq，为“By variables”选择 ‘Coded LotSize’，单击“Statistics”，选择“Sum”，然后单击 OK。这将计算出 $\sum{(d_1-\bar{d}_1)^2}=12566.6$ 和 $\sum{(d_2-\bar{d}_2)^2}=9610.3.$
    - 于是我们可以计算 $s_L = \sqrt{(12566.6+9610.3)/23} = 31.05$ 和 $L = (44.8151-28.4053)/(31.05\sqrt{(1/13+1/12)}) = 1.316.$
    - 选择 `Calc > Probability Distributions > t`，为“Degrees of freedom”输入“23”，选择“Input constant”，输入“1.316”，然后单击 OK。这将计算出 1.316 左侧的概率面积为 0.89943，这意味着检验的 *P* 值为 $2(1-0.89943) = 0.20,$ 即没有证据表明误差具有非恒定方差。
- Breusch-Pagan 检验（Cook-Weisberg 得分检验）：
    - 选择 `Calc > Calculator`，为“Store result in variable”输入“esq”，为“Expression”输入“‘RESI’^2”，然后单击 OK。这将计算出平方残差。
    - 拟合以 esq 为响应、LotSize 为预测变量的模型。观察 SSR$^{*}$ = 7896142。
    - 于是我们可以计算 $X^{2*} = (7896142/2) / (54825/25)^2 = 0.821.$
    - 选择 `Calc > Probability Distributions > Chi-Square`，为“Degrees of freedom”输入“1”，选择“Input constant”，输入“0.821”，然后单击 OK。这将计算出 0.821 左侧的概率面积为 0.635112，这意味着检验的 *P* 值为 $1-0.635112 = 0.36,$ 即没有证据表明误差具有非恒定方差。

### R 帮助 7：多元线性回归的估计、预测与模型假设

{{< reader-figure src="stat501-l07-Rlogo.png" alt="R 标志" caption="R 标志" >}}

#### IQ 与身体特征（置信区间和预测区间）

- 载入 iqsize 数据。
- 拟合 PIQ 关于 Brain 和 Height 的多元线性回归模型。
- 计算 Brain=90、Height=70 时平均 PIQ 的 95% 置信区间。
- 计算 Brain=79、Height=62 时平均 PIQ 的 95% 置信区间。
- 计算 Brain=90、Height=70 时个体 PIQ 的 95% 预测区间。

显示代码

```r
iqsize <- read.table("Data_files/iqsize.txt", header=T)
attach(iqsize)

model <- lm(PIQ ~ Brain + Height)
predict(model, interval="confidence", se.fit=T,
  newdata=data.frame(Brain=90, Height=70))

predict(model, interval="confidence", se.fit=T,
  newdata=data.frame(Brain=79, Height=62))

predict(model, interval="prediction",
  newdata=data.frame(Brain=90, Height=70))

detach(iqsize)
```

#### IQ 与身体特征（残差图和正态性检验）

- 载入 iqsize 数据。
- 拟合 PIQ 关于 Brain 和 Height 的多元线性回归模型。
- 绘制横轴为拟合（预测）值的残差图。
- 绘制横轴为 Brain 的残差图。
- 绘制横轴为 Height 的残差图。
- 绘制残差的直方图。
- 绘制残差的正态概率图，并在图中添加一条对角线。参数“datax”决定坐标轴的方向（默认为 false，数据绘在纵轴上；为 true 时，数据绘在横轴上）。
- 绘制横轴为 Weight 的残差图。
- 加载 `nortest` 包以使用正态性检验：
    - Anderson-Darling
    - Shapiro-Wilk（R 中没有 Ryan-Joiner）
    - Lilliefors（Kolmogorov-Smirnov）

显示代码

```r
iqsize <- read.table("Data_files/iqsize.txt", header=T)
attach(iqsize)
model <- lm(PIQ ~ Brain + Height)
plot(x=fitted(model), y=residuals(model),
  xlab="Fitted values", ylab="Residuals",
  panel.last = abline(h=0, lty=2))
plot(x=Brain, y=residuals(model),
  ylab="Residuals",
  panel.last = abline(h=0, lty=2))
plot(x=Height, y=residuals(model),
  ylab="Residuals",
  panel.last = abline(h=0, lty=2))
hist(residuals(model), main="")
qqnorm(residuals(model), main="", datax=TRUE)
qqline(residuals(model), datax=TRUE)
plot(x=Weight, y=residuals(model),
  ylab="Residuals",
  panel.last = abline(h=0, lty=2))
library(nortest)
ad.test(residuals(model))
shapiro.test(residuals(model))
lillie.test(residuals(model))
detach(iqsize)
```

#### Toluca 冰箱部件（误差方差恒定的检验）

- 载入 Toluca 数据。
- 拟合 WorkHours 关于 LotSize 的简单线性回归模型。
- 创建 lotgroup 因子变量，把样本分成两组。
- 加载 `car` 包以使用方差恒定的检验：
    - 修正的 Levene 检验（Brown-Forsythe）
    - Cook-Weisberg 得分检验（Breusch-Pagan）

显示代码

```r
toluca <- read.table("Data_files/toluca.txt", header=T)
attach(toluca)
model <- lm(WorkHours ~ LotSize)
lotgroup <- factor(LotSize<=70)
library(car)
leveneTest(residuals(model), group=lotgroup)

ncvTest(model)

detach(toluca)
```
