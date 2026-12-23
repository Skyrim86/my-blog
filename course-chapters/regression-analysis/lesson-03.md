## 概述

典型的回归分析包括以下步骤：

1. 建立模型
2. 估计模型
3. 评估模型
4. 使用模型

到目前为止，我们已经学会了如何建立和估计简单线性回归模型。我们也学过一些评估模型的方法（第 4 课还会学习更多评估方法）。本课我们将着重学习如何*使用模型*来回答两个具体的研究问题：

- 给定预测变量 *x* 的值，平均响应是多少？
- 给定预测变量 *x* 的值，响应可能取什么值？

具体来说，我们将学习如何计算和解释以下两种区间：

- 置信区间，用于在给定预测变量 *x* 的值时估计平均响应。
- 预测区间，用于在给定预测变量 *x* 的值时预测一个新的响应。

### 学习目标

学完本课，你应该能够：

1. 区分估计平均响应（置信区间）与预测一个新的观测值（预测区间）。
2. 理解哪些因素会影响平均响应的置信区间的宽度。
3. 理解为什么新响应的预测区间比相应的平均响应的置信区间更宽。
4. 知道预测区间的公式在很大程度上依赖于误差项服从正态分布这一条件，而当样本较大时，置信区间的公式对这一条件的依赖程度没有那么高。
5. 知道利用本课所学的内容和方法可以回答哪些类型的研究问题。

## 3.1 研究问题

本课我们要回答两类不同的研究问题。无论在这里，还是在整个统计实践中，我们的目标都是把研究问题转化为合理的统计程序。

让我们先看看这两类研究问题的例子。本课我们将学习如何回答它们。

1. **所有** 18 至 24 岁的美国女性的平均体重 $\mu$ 是多少？

如果我们想**估计** $\mu$，怎样的估计比较好呢？一个合理的做法似乎是从 18 至 24 岁的美国女性中抽取一个随机样本，用样本的平均体重 $\bar{y}$ 来计算 $\mu$ 的置信区间。

2. **一名** 18 至 24 岁的美国女性的体重 *y* 是多少？

如果我们想**预测 *y***，怎样的预测比较好呢？一个合理的做法似乎仍是从 18 至 24 岁的美国女性中抽取一个随机样本，用样本的平均体重 $\bar{y}$ 来计算 *y* 的“预测区间”。

当然，一个人的体重与身高高度相关。在回答上面两个问题时，如果把身高考虑进去，我们很可能会得到更好的答案。这时，估计回归方程就派上用场了。

下面是一个由 *n* = 10 人组成的样本的体重和身高数据（[学生身高和体重数据](https://online.stat.psu.edu/stat501/Data_files/student_height_weight.txt)）：

{{< reader-figure src="stat501-l03-fig-studenthtwtscatter-1.png" alt="学生身高和体重数据集中体重 wt 与身高 ht 的散点图" caption="图 3.1：wt 与 ht 的散点图" >}}

如果用样本中这 10 人的平均体重来估计 $\mu$，我们就会断言，*无论*身高多少，所有 18 至 24 岁的美国女性的平均体重都是 158.8 磅。同样，如果用样本中这 10 人的平均体重来预测 *y*，我们就会断言，一名 18 至 24 岁的美国女性，*无论*身高多少，体重都是 158.8 磅。

另一方面，如果用估计回归方程来估计 $\mu$，我们就会断言，所有年龄在 18 至 24 岁、*身高只有 64 英寸*的美国女性的平均体重为 -266.5 + 6.1(64) = 123.9 磅。同样，我们会预测，一名年龄在 18 至 24 岁、*身高只有 64 英寸*的美国女性的体重 *y* 为 123.9 磅。这个例子清楚地表明，考虑到一个人的身高后，我们对研究问题给出的答案会大不相同（而且更好！）。

{{< reader-block "Note" "译者注" >}}
原文用已舍入的回归系数计算，得到 123.9 磅。用本课 R 代码拟合模型，按未舍入的系数计算，预测值约为 126.27 磅。
{{< /reader-block >}}

我们要弄清楚，**估计** $\mu_{Y}$ 是一回事，**预测 *y*** 又是另一回事。（注意，我们给 $\mu$ 加上下标 *Y*，是为了明确我们说的是响应变量 *Y* 的均值，而非预测变量 *x* 的均值。）

让我们回到先前的例子，考察预测变量“高中 GPA”与响应变量“大学入学考试成绩”之间可能存在的关系。

{{< reader-figure src="stat501-l03-fig-gpavsentrance5-1.png" alt="高中 GPA 与大学入学考试成绩的散点图" caption="图 3.2：高中 GPA 与大学入学考试成绩" >}}

在这个例子中，关于响应变量，我们可以提出两个不同的研究问题：

- 在高中 GPA 为 3 的学生这个子总体中，大学入学考试成绩的均值是多少？（回答这个问题需要估计 *x* = 3 时的平均响应 $\mu_{Y}$。）
- 对于一名高中 GPA 为 3 的学生，我们可以预测其大学入学考试成绩是多少？（回答这个问题需要预测 *x* = 3 时的响应 $y_{\text{new}}$。）

这两个研究问题可以用更一般的方式来表述：

- 当预测变量的值为 $x_{h}$ 时，平均响应 $\mu_{Y}$ 是多少？
- 当预测变量的值为 $x_{h}$ 时，一个新的响应 $y_{\text{new}}$ 会取什么值？

让我们再看一个例子，即响应变量“皮肤癌死亡率”与预测变量“纬度”之间的关系（[皮肤癌数据](https://online.stat.psu.edu/stat501/Data_files/skincancer.txt)）。同样，关于响应变量，我们可以提出两个不同的研究问题：

- 北纬 40 度的**所有地点**的皮肤癌死亡率的期望值（均值）是多少？
- 对于北纬 40 度的**某一个地点**，比如宾夕法尼亚州的钱伯斯堡，预测的皮肤癌死亡率是多少？

从某种意义上说，回答这两个研究问题很简单。两者都只需用到估计回归方程：

{{< reader-figure src="stat501-l03-fig-skincancerchambersburg-1.png" alt="纬度与皮肤癌死亡率的回归图，图中标出了宾夕法尼亚州钱伯斯堡的估计值" caption="图 3.3：Lat 与 Mort 的回归图（钱伯斯堡）" >}}

也就是说，$\hat{y}_h=b_0+b_1x_h$ 是这两个研究问题各自的最佳答案。它既是我们对 $x_{h}$ 处平均响应的最佳猜测，也是我们对 $x_{h}$ 处一个新响应的最佳猜测：

- 对于北纬 40 度的**所有地点**，我们对平均皮肤癌死亡率的最佳估计是每 1000 万人中有 389.19 - 5.97764(40) = 150 人死亡。
- 对于宾夕法尼亚州的钱伯斯堡，我们对皮肤癌死亡率的最佳预测是每 1000 万人中有 389.19 - 5.97764(40) = 150 人死亡。

这两个答案都有一个问题：如果我们抽取的是另一个随机样本，就会得到完全不同的答案。和往常一样，要对研究问题的答案有信心，我们应该在最佳猜测值的两侧给出一个区间。接下来两节我们将学习如何做到这一点。具体来说，我们先学习“$\mu_Y$ 的**置信区间**”，再学习“$y_{\text{new}}$ 的**预测区间**”。

### 试一试！

#### 研究问题

对下面的每种情形，判断所关心的研究问题是要估计平均响应 $\mu_{Y}$，还是要预测一个新的响应 $y_{\text{new}}$。

{{< reader-exercise source="STAT 501 · 3.1 Try It!" >}}
1. 一位研究者想回答这样一个问题：“每天吸 2 包烟的人的平均预期寿命是多少？”

<!-- solution -->

估计均值
{{< /reader-exercise >}}

{{< reader-exercise source="STAT 501 · 3.1 Try It!" >}}
2. 一位研究者想回答这样一个问题：“一名患有肺气肿的 80 岁女性的肺功能如何？”

<!-- solution -->

预测一个新的响应
{{< /reader-exercise >}}

{{< reader-exercise source="STAT 501 · 3.1 Try It!" >}}
3. 一位研究者想回答这样一个问题：“身高为 65 英寸的女性的典型体重是多少？”

<!-- solution -->

估计均值
{{< /reader-exercise >}}

## 3.2 平均响应的置信区间

本节关注的是预测变量取值为 $x_{h}$ 时，平均响应 $\mu_{Y}$ 的置信区间，也称为“*t* 区间”。我们直接来学习置信区间的公式。和往常一样，用文字表述的一般公式为：

样本估计值 ±（*t* 乘数 × 标准误）

用记号表示则为：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left( \frac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$$

其中：

- $\hat{y}_h$ 是预测变量取值为 $x_h$ 时响应的“**拟合值**”或“**预测值**”。
- $t_{(1-\alpha/2, n-2)}$ 是“**t 乘数**”。注意，*t* 乘数的自由度为 *n*−2（而非 *n*−1），因为置信区间用到了均方误差（*MSE*），而它的分母是 *n*−2。
- $\sqrt{MSE \times \left( \frac{1}{n} + \frac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$ 是“**拟合值的标准误**”。它取决于均方误差（*MSE*）、样本量（*n*）、预测变量的取值 $x_h$ 与预测变量各取值的平均值 $\bar{x}$ 之间的距离的平方，即 $(x_h-\bar{x})^2$，以及预测变量各取值 $x_i$ 与其平均值 $\bar{x}$ 之间的距离的平方和，即 $\sum(x_i-\bar{x})^2$。

好在实际应用中，我们不必自己套用公式计算置信区间，Minitab 等统计软件会替我们做这些繁琐的计算。来看看以“皮肤癌死亡率”为响应、“纬度”为预测变量的例子中，Minitab 给出的输出（[皮肤癌数据](https://online.stat.psu.edu/stat501/Data_files/skincancer.txt)）：

### Mort 的预测

#### 回归方程

Mort = 389.2 - 5.978 Lat

#### 设置

| Variable | Setting |
|----------|---------|
| Lat      | 40      |

#### 预测

| Fit     | SE Fit  | 95% CI                 | 95% PI             |
|---------|---------|------------------------|--------------------|
| 150.084 | 2.74500 | **(144.562, 155.606)** | (111.235, 188.933) |

这份输出告诉我们：

- 在“**设置**”（Settings）部分，Minitab 列出了我们要求计算 $\mu_{Y}$ 的置信区间时所指定的 $x_{h}$ 值（北纬 40 度）。
- 在“**预测**”（Prediction）部分，Minitab 给出了一个 95% 置信区间。我们有 95% 的把握认为，北纬 40 度所有地点的平均皮肤癌死亡率介于每 1000 万人死亡 144.562 人与 155.606 人之间。
- 在“**预测**”（Prediction）部分，Minitab 还给出了预测值 $\hat{y}_h$（“**Fit**” = 150.084）、拟合值的标准误（“**SE Fit**” = 2.74500），以及新响应的 95% 预测区间（我们将在下一节讨论）。

### 影响平均响应 $\mu_{Y}$ 的 t 区间宽度的因素

既然我们总是让统计软件代为计算，为什么还要费心学习 $\mu_{Y}$ 的置信区间公式呢？和往常一样，利用这个公式，我们可以研究哪些因素会影响 $\mu_{Y}$ 的置信区间的宽度。再来看一下这个公式：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left( \dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$$

因此，$\mu_{Y}$ 的置信区间的宽度为：

$$2 \times \left(t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left( \dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}\right)$$

那么，我们可以怎样影响算出的 $\mu_{Y}$ 的区间宽度呢？

- **随着均方误差（*MSE*）减小，区间的宽度也随之减小。** *MSE* 估计的是数据围绕未知的总体回归线自然波动的程度，因而除了确保测量时尽可能仔细以外，我们几乎无法控制 *MSE*。（本课程稍后讨论“模型选择”时，还会回到这个问题。）
- **降低置信水平时，*t* 乘数随之减小，因而区间宽度也随之减小。** 实际应用中，我们一般不愿把置信水平设在 90% 以下。
- **增大样本量 *n* 时，区间的宽度会减小。** 样本量完全由我们掌握，唯一的限制是时间和经费。
- 预测变量的取值越分散，$\sum(x_i-\bar{x})^2$ 就越大，因而区间就越窄。一般来说，你应该确保预测变量的取值足够分散，避免过于集中。
- $x_{h}$ 越接近样本中预测变量各取值的平均值 $\bar{x}$，$(x_h-\bar{x})^2$ 就越小，因而区间就越窄。如果你打算用估计回归方程来估计预测变量取值为 $x_{h}$ 时的 $\mu_{Y}$，就应该留意，$x_{h}$ 越接近 $\bar{x}$，置信区间就越窄。

我们再以“皮肤癌死亡率”为响应、“纬度”为预测变量的例子来看看最后这一点：

#### 设置

| New Obs | Latitude |
|---------|----------|
| **1**   | 40.0     |
| **2**   | 28.0     |

#### 预测

| New | Fit        | SE Fit.  | 95.0% CI           | 95.0% PI          |
|-----|------------|----------|--------------------|-------------------|
| 1   | **150.08** | **2.75** | **(144.6, 155.6)** | (111.2, 188.93)   |
| 2   | **221.82** | **7.42** | **(206.9, 236.8)** | (180.6, 263.07) X |

X Denotes an unusual point relative to predictor levels used to fit the model

Mean of Lat 39.533

Minitab 的输出给出了北纬 40 度（第一行）和北纬 28 度（第二行）处 $\mu_{Y}$ 的 95% 置信区间。数据集中 49 个州的平均纬度为北纬 39.533 度。

{{< reader-block "Note" "译者注" >}}
原文写作“49 个州”。所链接的数据中有 48 个州和华盛顿特区，共 49 个观测地点。

另：此处保留**原件显示值 236.8**（表、正文与按显示值算的宽度均照原文）。按官方链接的 skincancer.txt（n = 49，df = 47）与同一 OLS 模型独立复算，北纬 28 度均值响应的 95% 置信上限约为 **236.7456**，按同表一位小数通常应显示 236.7；拟合值 221.82、SE Fit 7.42、下界约 206.885 及预测区间均可复现。这是原件显示值与可复算值的尾差，不等同于方法错误；原软件/数据精度及显示根因未能确认，本候选不据复算值擅改原表。
{{< /reader-block >}}

这份输出告诉我们：

- 我们有 95% 的把握认为，北纬 40 度所有地点的平均皮肤癌死亡率介于每 1000 万人死亡 144.6 人与 155.6 人之间。
- 同样，我们有 95% 的把握认为，北纬 28 度所有地点的平均皮肤癌死亡率介于每 1000 万人死亡 206.9 人与 236.8 人之间。

北纬 40 度处的区间宽度（155.6 − 144.6 = 11 人死亡）小于北纬 28 度处的区间宽度（236.8 − 206.9 = 29.9 人死亡），因为 40 比 28 更接近样本均值 39.533。注意，Minitab 还很贴心地提醒我们（“**X 表示相对于拟合模型所用的预测变量水平而言不寻常的点**”），北纬 28 度远离样本中预测变量各取值的平均值。

### 什么时候可以使用 $\mu_{Y}$ 的置信区间公式？

我们还没有讨论什么时候可以使用 $\mu_{Y}$ 的置信区间公式。满足以下条件时就可以使用：

- $x_{h}$ 在数据集中 *x* 的取值范围内，也就是说，$x_{h}$ 在“**模型的适用范围**”内。但要注意，$x_{h}$ *不必是数据集中实际出现过的某个 x 值*。
- *满足“LINE”条件*，即线性、误差相互独立、误差服从正态分布、误差方差相等。即使误差项只近似服从正态分布，这个公式也适用。如果样本量很大，误差项甚至可以在相当大的程度上偏离正态分布。

## 3.3 新响应的预测区间

本节关注的是预测变量取值为 $x_h$ 时，新响应 $y_{new}$ 的预测区间。我们同样直接来学习预测区间的公式。和往常一样，用文字表述的一般公式为：

样本估计值 ±（*t* 乘数 × 标准误）

用记号表示则为：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left(1+ \frac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$$

其中：

- $\hat{y}_h$ 是预测变量取值为 $x_h$ 时响应的“**拟合值**”或“**预测值**”。
- $t_{(1-\alpha/2, n-2)}$ 是“**t 乘数**”。再次注意，*t* 乘数的自由度为 *n*−2（而非 *n*−1），因为预测区间用到了均方误差（*MSE*），而它的分母是 *n*−2。
- $\sqrt{MSE \times \left(1+ \frac{1}{n} + \frac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$ 是“**预测标准误**”，与估计 $\mu_Y$ 时“拟合值的标准误”很相似。与拟合值的标准误相比，预测标准误的根号内多了一个 *MSE* 项。（稍后会详谈。）

同样，实际应用中我们不会自己套用公式计算预测区间。我们会让 Minitab 等统计软件代为计算。来看看以“皮肤癌死亡率”为响应、“纬度”为预测变量的例子中的预测区间（[皮肤癌数据](https://online.stat.psu.edu/stat501/Data_files/skincancer.txt)）：

### Mort 的预测

#### 回归方程

Mort = 389.2 - 5.978 Lat

#### 设置

| Variable | Setting |
|----------|---------|
| Lat      | 40      |

#### 预测

| Fit     | SE Fit  | 95% CI             | 95% PI             |
|---------|---------|--------------------|--------------------|
| 150.084 | 2.74500 | (144.562, 155.606) | (111.235, 188.933) |

输出给出了北纬 40 度某一个地点的 95% 预测区间。我们有 95% 的把握认为，北纬 40 度某一个地点的皮肤癌死亡率介于每 1000 万人死亡 111.235 人与 188.933 人之间。

### 什么时候可以使用 $y_{new}$ 的预测区间公式？

所需条件与置信区间的条件相似，但稍严一些。满足以下条件时就可以使用：

- $x_{h}$ 在模型的适用范围内。同样，$x_{h}$ 不必是数据集中实际出现过的某个 x 值。
- *满足“LINE”条件*，即线性、误差相互独立、误差服从正态分布、误差方差相等。与置信区间公式不同，预测区间公式**高度**依赖于误差项服从正态分布这一条件。

### 理解两个公式的差别

在讨论 $\mu_{Y}$ 的置信区间时，我们利用公式研究了哪些因素会影响置信区间的宽度。这里无需再做一遍。由于两个公式十分相似，影响预测区间宽度的因素与影响置信区间宽度的因素完全相同。

这次我们来研究一下 $y_{new}$ 的预测区间公式：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left( 1+\dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$$

看看它与 $\mu_{Y}$ 的置信区间公式相比如何：

$$\hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \left(\dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$$

注意，两个公式唯一的差别在于，$y_{new}$ 的预测标准误的根号内多了一个 *MSE* 项，而 $\mu_{Y}$ 的拟合值的标准误中没有这一项。

我们试着理解预测区间，看看为什么会多出这一项 *MSE*。为此，我们先从一个更容易的问题入手。想一想，如果已知在某个特定的 $x_{h}$ 处响应的均值 $\mu_{Y}$，我们会怎样预测这个 $x_{h}$ 处的新响应 $y_{new}$？也就是说，假设已知在北纬 $x_{h} = 40^{o}$ 处，平均皮肤癌死亡率为每 100 万人死亡 150 人（方差为 400）。那么，俄亥俄州哥伦布市的皮肤癌死亡率预测值是多少？

{{< reader-block "Note" "译者注" >}}
原文此处写作“每百万人”，同一例题下文的 110 至 190 人及本课 R 代码的纵轴均以每千万人为单位。此处的 150 也应按每千万人理解。
{{< /reader-block >}}

由于已知 $\mu_{Y} = 150$ 和 $\sigma^{2} = 400$，我们可以利用“**经验法则**”。这条法则的内容之一是，对于服从正态分布的数据，95% 的测量值落在距均值 2 个标准差以内。也就是说，95% 的测量值落在以下两个值之间：

$$\mu_{Y}- 2\sigma \quad and \quad \mu_{Y}+ 2\sigma$$

把这条 95% 法则应用于这个 $\mu_{Y} = 150$、$\sigma= 20$ 的例子：

{{< reader-figure src="stat501-l03-fig-normalcurvemortality-1.png" alt="皮肤癌数据的正态曲线" caption="图 3.4：皮肤癌数据的正态曲线" >}}

北纬 40 度各地的皮肤癌死亡率中，95% 落在以下两个值之间：

$$150 - 2(20) = 110 \quad and \quad 150 + 2(20) = 190$$

也就是说，如果有人想知道北纬 40 度某个地点的皮肤癌死亡率，我们最好的猜测是每 1000 万人死亡 110 至 190 人。问题在于，计算时我们用到了 $\mu_{Y}$ 和 $\sigma$，而这些总体参数通常是未知的。现实情况是：

- **均值** $\mu_{Y}$ 通常未知。合乎情理的做法是用预测响应 $\hat{y}$ 来估计它。用 $\hat{y}$ 估计 $\mu_{Y}$ 的代价就是 $\hat{y}$ 的方差。也就是说，不同的样本会给出不同的预测值 $\hat{y}$，所以我们必须考虑 $\hat{y}$ 的这一方差。
- **方差** $\sigma^{2}$ 通常未知。合乎情理的做法是用 *MSE* 来估计它。

由于必须估计这些未知量，预测新响应时的变异取决于两个分量：

1. 用 $\hat{y}_h$ 估计均值 $\mu_{Y}$ 所产生的变异，记作“$\sigma^2(\hat{Y}_h)$”。（注意，这个量的估计值正是置信区间公式中拟合值的标准误的平方。）
2. 响应 *y* 的变异，记作“$\sigma^2$”。（注意，和往常一样，我们用均方误差 *MSE* 估计这个量。）

把这两个方差分量相加，得到：

$$\sigma^2+\sigma^2(\hat{Y}_h)$$

它的估计量为：

$$MSE+MSE \left( \dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum_{i=1}^{n}(x_i-\bar{x})^2} \right) =MSE\left( 1+\dfrac{1}{n} + \dfrac{(x_h-\bar{x})^2}{\sum_{i=1}^{n}(x_i-\bar{x})^2} \right)$$

认出这个量了吗？它就是 $y_{new}$ 的预测区间公式中出现的预测方差！

我们再比较一下这两个区间：

置信区间 $\mu_{Y}\colon \hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \times \left( \frac{1}{n} + \frac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$

预测区间 $y_{new}\colon \hat{y}_h \pm t_{(1-\alpha/2, n-2)} \times \sqrt{MSE \left( 1+\frac{1}{n} + \frac{(x_h-\bar{x})^2}{\sum(x_i-\bar{x})^2}\right)}$

这两个公式的差别在实际应用中意味着什么？

- 由于预测区间多了一个 *MSE* 项，在 $x_{h}$ 处，$\mu_{Y}$ 的 $\left( 1-\alpha \right) 100\%$ 置信区间总比同一 $x_{h}$ 处 $y_{new}$ 的相应 $\left( 1-\alpha \right) 100\%$ 预测区间窄。
- 如果在预测变量的样本均值 $\left(x_{h} = \bar{x}\right)$ 处计算区间，并增大样本量 *n*，置信区间的标准误就可以趋近于 0。由于预测区间多了一个 *MSE* 项，预测区间的标准误无法接近 0。

要理解第一点，最简单的办法是研究下面这张皮肤癌死亡率例图：

{{< reader-figure src="stat501-l03-fig-picimortality-1.png" alt="死亡率对纬度的回归图，标出 95% 置信区间和 95% 预测区间。" caption="图 3.5：预测区间与置信区间" >}}

注意，预测区间（95% PI，**紫色**）总比置信区间（95% CI，**绿色**）宽。此外，两个区间都在预测变量取值的平均值（约为 39.5）处最窄。

## 3.4 再看一个例子

**例 3.1（医院感染数据）** 医院感染风险数据集包含从美国东部和中北部抽取的 *n* = 58 家医院的样本（[地区 1 和 2 的医院感染数据](https://online.stat.psu.edu/stat501/Data_files/hospitalinfct_reg1and2.txt)）。响应变量 y 为 *InfctRsk* = 感染风险（发生感染的患者所占的百分比），预测变量 x 为 *Stay* = 平均住院天数（单位为天）。

### 回归分析：InfctRsk 对 Stay 的回归

#### 方差分析

| Source        | DF  | Adj SS  | Adj Ms  | F-Value | P-Value |
|---------------|-----|---------|---------|---------|---------|
| Regression    | 1   | 38.3059 | 38.3059 | 36.50   | 0.000   |
|   Stay        | 1   | 38.3059 | 38.3059 | 36.50   | 0.000   |
| Error         | 56  | 58.7763 | 1.0496  |         |         |
|   Lack-of-Fit | 54  | 58.5513 | 1.0843  | 9.64    | 0.098   |
|   Pure error  | 2   | 0.2250  | 0.1125  |         |         |
| Total         | 57  | 97.0822 |         |         |         |

#### 模型汇总

| S       | R-Sq   | R-Sq (adj) | R-Sq (pred) |
|---------|--------|------------|-------------|
| 1.02449 | 39.46% | 38.38%     | 35.07%      |

#### 系数

| Term         | Coef   | SE Coef | T-Value | P-Value | VIF  |
|--------------|--------|---------|---------|---------|------|
| **Constant** | -1.160 | 0.956   | -1.21   | 0.230   |      |
| **Stay**     | 0.5689 | 0.0942  | 6.04    | 0.000   | 1.00 |

#### 回归方程

InfctRsk = -1.160 + 0.5689 Stay

下面是包含 *x* = 10 时相关信息的 Minitab 输出。

### InfctRsk 的预测

#### 回归方程

InfctRsk = -1.160 + 0.5689 Stay

| Variable | Setting |
|----------|---------|
| Stay     | 10      |

| Fit     | SE Fit   | 95% CI             | 95% PI             |
|---------|----------|--------------------|--------------------|
| 4.52885 | 0.134602 | (4.25921, 4.79849) | (2.45891, 6.59878) |

我们可以作出以下观察：

1. 对于 95% CI 栏所列的区间，我们有 95% 的把握估计，在平均住院天数为 10 天的医院中，平均感染风险介于 4.25921 和 4.79849 之间。
2. 对于 95% PI 栏所列的区间，我们有 95% 的把握说，未来某一家平均住院天数为 10 天的医院，其感染风险介于 2.45891 和 6.59878 之间。
3. Fit 栏的值计算如下：$\hat{y} = -1.160 + 0.5689(10) = 4.529.$
4. SE Fit 栏的值是 $\hat{y}$ 的标准误，衡量用 $\hat{y}$ 估计 E(*Y*) 的准确程度。
5. 由于 *df* = *n* − 2 = 58 − 2 = 56，置信水平为 95% 时的乘数为 2.00324。E(Y) 的 95% 置信区间计算如下：

   $$
   \begin{aligned}
   &=4.52885 \pm (2.00324 \times 0.134602)\\
   &= 4.52885 \pm 0.26964\\
   &= (4.259, 4.798)
   \end{aligned}
   $$

6. 由于 S = $\sqrt{MSE}$ = 1.02449，95% 预测区间计算如下：

   $$
   \begin{aligned}
   &=4.52885 \pm (2.00324 \times \sqrt{1.02449^2 + 0.134602^2})\\
   &= 4.52885 \pm 2.0699 = (2.459, 6.599)
   \end{aligned}
   $$

下图展示了我们一直在讨论的置信区间（CI）与预测区间（PI）之间的区别。

{{< reader-figure src="stat501-l03-hosp_infct_plot.png" alt="感染风险与平均住院天数的单幅散点图，叠加红色回归线、绿色虚线 95% 置信带和紫色虚线 95% 预测带；预测带更宽。" caption="图 3.6" >}}

还有几点值得注意：

1. 注意，E(*Y*) 的置信限靠近回归线。这些置信限的用途是估计回归线的“真实”位置。
2. 注意，预测限（右图）之间包含了大部分数据。这些预测限描述的是单个 *y* 值的位置。
3. 注意，预测区间比置信区间宽。从公式中也能看出这一点。

{{< reader-block "Note" "译者注" >}}
原件此处及原替代文字称两幅并排散点图和“右图”；锁定快照实际只有一张单面板合并图，回归线、95% CI 与 95% PI 带叠加在同一坐标内。可见正文的“右图”是原文表述，不代表另有子图；本候选的替代文字按实际图像描述。
{{< /reader-block >}}

[视频 3.1：置信区间与预测区间的区别](https://www.youtube.com/embed/cRmYOkb0irc)

## 软件帮助 3

以下各节介绍本课中各分析过程的 Minitab 和 R 命令。

### Minitab 帮助 3：简单线性回归中的估计与预测

#### 学生的身高与体重

- [执行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，其中 y = wt，x = ht。
- [创建拟合线图。](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)
- 使用 `Editor > Add > Reference Lines`，在平均体重处添加一条水平线。
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)，以预测身高 = 64 时的体重。

#### 皮肤癌死亡率

- [执行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，其中 y = Mort，x = Lat。
- [创建拟合线图。](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)，计算 Lat = 40 和 28 时 E(Mort) 的 95% 置信区间。
- 计算 mean(Lat)。
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)，计算 Lat = 40 时 Mort 的 95% 预测区间。
- [创建带有置信带和预测带的拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot-with-confidence-and-prediction-bands)。

#### 医院感染风险

- 使用 `Data > Subset Worksheet`，只选取地区 1 或 2 的医院。
- [绘制基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，展示 Stay 与 InfctRsk 的关系。
- 使用 `Data > Subset Worksheet`，只选取 Stay < 16 的医院（即剔除 Stay 取值极端的两家医院）。
- [执行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，其中 y = InfctRsk，x = Stay。
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)，计算 Stay = 10 时 E(InfctRsk) 的 95% 置信区间以及 Stay = 10 时 InfctRsk 的 95% 预测区间。
- [创建带有置信带和预测带的拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot-with-confidence-and-prediction-bands)。

### R 帮助 3：简单线性回归中的估计与预测

{{< reader-figure src="stat501-l01-rlogo.png" alt="R 标志" >}}

#### 学生的身高与体重

- 载入 heightweight 数据。
- 拟合简单线性回归模型，其中 y = wt，x = ht。
- 绘制数据的散点图，在图中画出简单线性回归线，并在平均体重处画一条水平线。
- 用该模型预测身高 = 64 时的体重。

显示代码

```r
heightweight <- read.table("Data_files/student_height_weight.txt", header=T)
attach(heightweight)

model <- lm(wt ~ ht)
plot(x=ht, y=wt,
     main = "Scatterplot of wt vs ht",
     panel.last = c(lines(sort(ht), fitted(model)[order(ht)]),
                    abline(h=mean(wt))))
mean(wt)
predict(model, newdata=data.frame(ht=64))

detach(heightweight)
```

#### 皮肤癌死亡率

- 载入皮肤癌数据。
- 拟合简单线性回归模型，其中 y = Mort，x = Lat。
- 绘制数据的散点图，并在图中画出简单线性回归线。
- 用该模型计算 Lat = 40 和 28 时 E(Mort) 的 95% 置信区间。
- 计算 mean(Lat)。
- 用该模型计算 Lat = 40 时 Mort 的 95% 预测区间。
- 绘制数据的散点图，并在图中画出简单线性回归线、置信区间的上下限和预测区间的上下限。

显示代码

```r
skincancer <- read.table("Data_files/skincancer.txt", header=T)
attach(skincancer)

model <- lm(Mort ~ Lat)
plot(x=Lat, y=Mort,
     xlab="Latitude (at center of state)", ylab="Mortality (deaths per 10 million)",
     main="Skin Cancer Mortality versus State Latitude",
     panel.last = lines(sort(Lat), fitted(model)[order(Lat)]))
predict(model, interval="confidence", se.fit=T,
        newdata=data.frame(Lat=c(40, 28)))
mean(Lat)

predict(model, interval="prediction",
        newdata=data.frame(Lat=40))

plot(x=Lat, y=Mort,
     xlab="Latitude (at center of state)", ylab="Mortality (deaths per 10 million)",
     ylim=c(60, 260),
     panel.last = c(lines(sort(Lat), fitted(model)[order(Lat)]),
                    lines(sort(Lat),
                          predict(model,
                                  interval="confidence")[order(Lat), 2], col="green"),
                    lines(sort(Lat),
                          predict(model,
                                  interval="confidence")[order(Lat), 3], col="green"),
                    lines(sort(Lat),
                          predict(model,
                                  interval="prediction")[order(Lat), 2], col="purple"),
                    lines(sort(Lat),
                          predict(model,
                                  interval="prediction")[order(Lat), 3], col="purple")))

detach(skincancer)
```

#### 医院感染风险

- 载入 infectionrisk 数据。
- 只选取地区 1 或 2 的医院。
- 绘制 Stay 与 InfctRsk 的散点图。
- 只选取 Stay < 16 的医院（即剔除 Stay 取值极端的两家医院）。
- 拟合简单线性回归模型，其中 y = InfctRsk，x = Stay。
- 用该模型计算 Stay = 10 时 E(InfctRsk) 的 95% 置信区间。
- 用该模型计算 Stay = 10 时 InfctRsk 的 95% 预测区间。
- 绘制数据的散点图，并在图中画出简单线性回归线、置信区间的上下限和预测区间的上下限。

显示代码

```r
infectionrisk <- read.table("Data_files/infectionrisk.txt", header=T)
infectionrisk <- infectionrisk[infectionrisk$Region==1 | infectionrisk$Region==2, ]
attach(infectionrisk)
plot(x=Stay, y=InfctRsk)
detach(infectionrisk)
infectionrisk <- infectionrisk[infectionrisk$Stay<16, ]
attach(infectionrisk)
plot(x=Stay, y=InfctRsk)

model <- lm(InfctRsk ~ Stay)

predict(model, interval="confidence",
        newdata=data.frame(Stay=10))
plot(x=Stay, y=InfctRsk,
     ylim=c(0, 9),
     panel.last = c(lines(sort(Stay), fitted(model)[order(Stay)]),
                    lines(sort(Stay),
                          predict(model,
                                  interval="confidence")[order(Stay), 2], col="green"),
                    lines(sort(Stay),
                          predict(model,
                                  interval="confidence")[order(Stay), 3], col="green"),
                    lines(sort(Stay),
                          predict(model,
                                  interval="prediction")[order(Stay), 2], col="purple"),
                    lines(sort(Stay),
                          predict(model,
                                  interval="prediction")[order(Stay), 3], col="purple")))

detach(infectionrisk)
```

{{< reader-block "Note" "译者注" >}}
原文代码单独输出了 Stay = 10 时的置信区间。预测区间仅用于绘图，未按步骤单独输出 Stay = 10 时的预测区间。
{{< /reader-block >}}
