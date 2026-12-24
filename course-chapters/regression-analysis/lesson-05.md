## 概述

本课中，我们迎来课程中第一次（也是最后一次？！）重大跃迁。我们从只有一个预测变量的简单线性回归模型转向有两个或更多预测变量的多元线性回归模型。也就是说，我们用“简单”表示模型只有一个预测变量，用“多元”表示模型至少有两个预测变量。

在多元回归情形中，由于预测变量的数量可能很大，用矩阵定义回归模型及随后的分析更为高效。本课以矩阵形式讨论一些较重要的多元回归公式。如果你对这些内容不确定，现在或许适合看看 STAT Online 网站上的 [矩阵代数复习](https://online.stat.psu.edu/statprogram/reviews/matrix-algebra)。

### 好消息！

好消息是，你学过的简单线性回归模型的所有内容都可以推广到多元线性回归模型，至多需要稍作修改。想想看，你不必忘掉学过的那些知识！具体来说，

- 两种模型有类似的“LINE”假设。真正的区别在于，简单线性回归考虑单个预测变量固定取值处的误差分布，而多元线性回归必须考虑所有预测变量取一组固定值时的误差分布。我们先前学过的所有模型检查方法都适用于多元线性回归，但由于现在有多个预测变量，过程会更复杂。第 7 课将进一步探讨这个问题。
- 在多元线性回归中，$R^2$ 的使用和解释保持不变。不过，我们还可以使用“调整后的” $R^2$，它有助于建立模型。第 10 课将进一步讨论这一指标。
- 对自由度稍作推广后，我们使用回归斜率系数的 *t* 检验和 *t* 区间，评估在控制模型中所有其他预测变量的影响后，某个预测变量是否与响应存在显著的线性关系。
- 对自由度稍作推广后，我们使用预测区间预测个体响应，使用置信区间估计均值响应。第 7 课将进一步探讨这些内容。

### 学习目标

学完本课，你应该能够：

1. 知道如何在多元回归情形下计算单个斜率参数的置信区间。
2. 能够解释多元回归模型的系数。
3. 理解多元回归模型的适用范围。
4. 理解多元回归中 $R^2$ 的计算和解释。
5. 理解多元回归中调整后的 $R^2$ 的计算和使用。

## 5.1 智商与身体特征的例子

**例 5.1（智商与身体特征）** 让我们直接看看使用多元线性回归模型的一些“现实生活”实例。请注意，每个模型都有不止一个预测变量。你也可以留意这些例子及其所得模型的异同。最重要的是，现在不必担心掌握所有细节。接下来的课程会更详细地重访类似例子。眼下，我希望这些例子能让你体会多元回归的丰富性。

#### 一个人的脑部大小和身体大小能预测其智力吗？

为了回答上述研究问题，一些研究者（Willerman 等，1991）从 38 名大学生的样本中收集了以下数据（[IQ Size 数据](https://online.stat.psu.edu/stat501/Data_files/iqsize.txt)），其中 *n* = 38：

- **响应（$y$）** ：修订版韦氏成人智力量表的操作智商分数（**PIQ**）。研究者用这一变量衡量个体的智力。
- **潜在预测变量（$X_{1}$）** ：依据 **MRI** 扫描所得计数的脑部大小（以计数/10,000 给出）。
- **潜在预测变量（$X_{2}$）** ：**身高**，单位为英寸。
- **潜在预测变量（$X_{3}$）** ：**体重**，单位为磅。

一如既往，面对一组数据，我们首先应该绘图。当然，在多元回归情形下，绘图稍有挑战，因为每对变量都有一张散点图。我们不仅要考虑响应与各预测变量之间的关系，还要考虑预测变量彼此之间的关系。

研究所有变量之间关系的一种常见方法是使用“**散点图矩阵**”。基本上，散点图矩阵将每对变量的散点图有序地排列成阵列。下面是脑部和身体大小例子的一种散点图矩阵：

[图 5.1 交互式 IQ Size 数据散点图矩阵](https://h5p.org/h5p/embed/436311)

对于矩阵中的每张散点图，$y$ 轴上的变量显示在该图所在行的左端，*x* 轴上的变量显示在该图所在列的底部。试着识别矩阵中六张散点图各自的 *y* 轴和 *x* 轴变量。你可以**选择**上面矩阵中的加号图标来检查自己的理解。

顺便说一下，如果你好奇，每条轴上的刻度标记位于从最小值起数据范围的 25% 和 75% 处。也就是说：

- 第一个刻度 = ((最大值 - 最小值) * 0.25) + 最小值
- 第二个刻度 = ((最大值 - 最小值) * 0.75) + 最小值

那么，散点图矩阵告诉了我们什么？当然，图的一种用途是简单地检查数据。是否存在明显错误的数据？散点图还展示了每对变量之间**不考虑其他变量时的边际关系**。例如，脑部大小似乎是 PIQ 的最佳单一预测变量，但这些关系都不特别强。在多元线性回归中，挑战在于看清响应 *y* 如何与全部三个预测变量**同时**发生关系。

我们总是通过为数据建立模型来开始回归分析。对于脑部和身体大小的例子，一种可能的**含三个定量预测变量的多元线性回归模型**是：

$$
y_i=(\beta_0+\beta_1x_{i1}+\beta_2x_{i2}+\beta_3x_{i3})+\epsilon_i
$$

其中：

- $y_{i}$ 是学生 i 的智力（**PIQ**）
- $x_{i1}$ 是学生 i 的脑部大小（**MRI**）
- $x_{i2}$ 是学生 i 的身高（**Height**）
- $x_{i3}$ 是学生 i 的体重（**Weight**）

且**独立的**误差项 $\epsilon_{i}$ 服从均值为 0、**方差相等**且为 $\sigma^{2}.$ 的**正态**分布。

**注意！**

关于这个模型，有几点值得注意：

- 因为我们有多个预测变量（*x*），所以采用稍有变化的记号。现在给 *x* 变量（例如 $x_{i1},$ $x_{i2},$ 和 $x_{i3}$）加上 1、2、3 下标，以区分三个不同的定量变量。我们也给斜率参数加上相应数字的下标（例如 $\beta_{1}$ $\beta_{2}$ 和 $\beta_{3}$）。
- 多元线性回归模型仍须满足“LINE”条件。线性部分来自所建立的回归函数，即我们所说的“**对参数线性**”。这只是说，每个 beta 系数乘以一个预测变量或一个或多个预测变量的变换。第 9 课将看到，例如模型 $y=\beta_0+\beta_1x+\beta_2x^2+\epsilon,$ 即使表示 *y* 与 $x.$ 之间的曲线关系，也是多元**线性**回归模型。

当然，我们进行回归分析几乎总是为了回答某种研究问题。你能想到研究者在这里可能想回答的问题吗？下面这些问题如何？你会用什么方法回答每个研究问题？（括号中的方法似乎合理吗？）

- 哪些预测变量（如果有的话），即脑部大小、身高或体重，可以解释智商分数的部分变异？（分别进行假设检验，检验每个斜率参数是否可能为 0。）
- 考虑身高和体重后，脑部大小对 PIQ 有什么影响？（计算并解释脑部大小斜率参数的置信区间。）
- 给定脑部大小、身高和体重，个体的 PIQ 是多少？（计算并解释响应的预测区间。）

让我们看看请 Minitab 估计上述多元回归模型时得到的输出：

### 回归分析：PIQ 对 Brain、Height、Weight

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 3 | 5572.7 | 1857.58 | 4.74 | 0.007 |
| Brain | 1 | 5239.2 | 5239.23 | 13.37 | 0.001 |
| Height | 1 | 1934.7 | 1934.71 | 4.94 | 0.033 |
| Weight | 1 | 0.0 | 0.0 | 0.00 | 0.998 |
| Error | 34 | 13321.8 | 391.82 |  |  |
| Total | 37 | 188946 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 19.7944 | 29.49% | 23.27% | 12.76% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 11.4 | 63.0 | 1.77 | 0.086 |  |
| Brain | 2.060 | 0.563 | 3.66 | 0.001 | 1.58 |
| Height | -2.73 | 1.23 | -2.22 | 0.033 | 2.28 |
| Weight | 0.001 | 0.197 | 0.00 | 0.998 | 2.02 |


{{< reader-block "Note" "译者注" >}}
原文上表的常数项为 11.4，回归方程为 111.4，方差分析表的总平方和为 188946。用原始数据复算，截距约为 111.35，总平方和约为 18894.55。
{{< /reader-block >}}

#### 回归方程

PIQ = 111.4 + 2.060 Brain - 2.73 Height + 0.001 Weight

注意，大部分输出看起来与以前相同！仅有的实质区别是：

- 估计回归方程中出现了更多预测变量，因此系数表中标为“Term”的列里也出现了更多预测变量。
- 方差分析表中每个预测变量项都增加了一行。Minitab 默认用这些值表示相对于包含所有其余项的模型而言，每一项使误差平方和减少的量（即调整平方和或 III 型平方和）。可以通过 Minitab 的回归选项改用顺序平方和或 I 型平方和，它表示将某项加入仅包含其前面各项的模型时误差平方和减少的量。

稍后我们会进一步了解这些区别，现在先关注你已经知道的内容。输出告诉我们：

- $R^{2}$ 为 29.49%。这告诉我们，考虑脑部大小、身高和体重后，智力（以 PIQ 量化）的变异减少了 29.49%。
- 调整后的 $R^{2}$（标为 **R-sq(adj)** ）为 23.27%。考虑 PIQ 的不同多元线性回归模型时，我们可以用此值帮助比较模型。
- 系数表中 *t* 检验的 *P* 值表明，Brain（*P* = 0.001）和 Height（*P* = 0.033）的斜率参数显著不同于 0，而 Weight（*P* = 0.998）的斜率参数则不显著。
- 方差分析 *F* 检验的 *P* 值（*P* = 0.007）表明，包含 Brain、Height 和 Weight 的模型比不考虑这三个预测变量更有助于预测智力。（注意，这并不告诉我们含这三个预测变量的模型是**最佳**模型！）

那么，我们对多元线性回归已经有了不错的开端。让我们看看另一个例子。

## 5.2 地下空气质量的例子

**例 5.2（地下空气质量）** **生活在地下洞穴中的雏鸟有什么呼吸习惯？**

有些哺乳动物在地下挖洞生活。科学家发现，这些洞穴中的空气质量不如地面上的空气质量。事实上，有些哺乳动物改变呼吸方式，以适应地下空气质量较差的环境。

一些研究者（Colby 等，1987）想知道，生活在地下洞穴中的崖沙燕雏鸟是否也改变呼吸方式。研究者对 *n* = 120 只崖沙燕雏鸟进行了随机实验。在一个地下洞穴中，他们将氧气百分比设为四个不同水平（13%、15%、17% 和 19%），将二氧化碳百分比设为五个不同水平（0%、3%、4.5%、6% 和 9%）。在由此产生的 5 × 4 = 20 种实验条件下，研究者观察了每组 6 只崖沙燕雏鸟中每只每分钟呼吸的空气总体积。这样，他们获得了以下关于 *n* = 120 只崖沙燕雏鸟的数据（[Baby birds](https://online.stat.psu.edu/stat501/Data_files/babybirds.txt)）：

- **响应**（*y*）：每分钟通气量（**Vent**），即每分钟呼吸的空气总体积，的百分比增加。
- **潜在预测变量**（$X_{1}$）：雏鸟呼吸的空气中氧气的百分比（**O2**）。
- **潜在预测变量**（$X_{2}$）：雏鸟呼吸的空气中二氧化碳的百分比（**CO2**）。

下面是研究者所得数据的散点图矩阵：

{{< reader-figure src="stat501-l05-fig-matrixplotvent-1.png" alt="图 5.2 地下空气质量数据的散点图矩阵" caption="图 5.2 地下空气质量数据的散点图矩阵" >}}

这张散点图矩阵告诉我们什么？你是否认同以下说法？

- 每分钟通气量（**Vent**）与氧气百分比（**O2**）之间似乎没有明显关系。
- 每分钟通气量（**Vent**）与二氧化碳百分比（**CO2**）之间的关系似乎是弯曲的，且误差方差在增加。
- 氧气百分比（**O2**）与二氧化碳百分比（**CO2**）之间的图呈现实验条件散点图的经典形态。该图表明两个变量完全没有相关性。你应该能从图中观察到构成 5×4 = 20 种实验条件的 4 个 **O2** 水平和 5 个 **CO2** 水平。

当我们有一个响应变量和仅两个预测变量时，还可以使用另一种有时很有用的图，即“**三维散点图**”：

[图 5.3 交互式三维散点图](https://h5p.org/h5p/embed/436384)

如果将估计回归方程加到图中，你认为用一个词可以描述它是什么样子？拖动上图底部的滑块，显示此数据的估计回归方程图。它看起来像一个“**平面**”，这是否说得通？顺便说一下，仍然重要的是记住，图中描绘的平面只是我们试图研究的总体中实际平面的一个估计。

下面是一个合理的“**一阶**”模型，含有**两个定量预测变量**，我们在尝试概括数据趋势时可以考虑它：

$$
y_i=(\beta_0+\beta_1x_{i1}+\beta_2x_{i2})+\epsilon_i
$$

其中：

- $y_{i}$ 是崖沙燕雏鸟 *i* 的每分钟通气量百分比
- $x_{i1}$ 是崖沙燕雏鸟 *i* 所处空气中氧气的百分比
- $x_{i2}$ 是崖沙燕雏鸟 *i* 所处空气中二氧化碳的百分比

且**独立的**误差项 $\epsilon_i$ 服从均值为 0、**方差相等**且为 $\sigma^{2}.$ 的**正态**分布。

“**一阶**”这一形容词用来描述所有预测变量项的最高幂均为一的模型。在这里，$x_{i1},$ 的幂虽然通常不写出来，却是一。$x_{i2}$ 的幂也为一，虽然没有写出。因此，我们建立的模型可以归类为“一阶模型”。二阶模型的一个例子是 $y=\beta_0+\beta_1x+\beta_2x^2+\epsilon.$

你的研究问题准备好了吗？下面这些问题如何？（括号中的方法似乎适合回答研究问题吗？）

- 考虑二氧化碳后，氧气与每分钟通气量有关吗？（进行假设检验，检验 O2 的斜率参数是否为 0。）
- 考虑氧气后，二氧化碳与每分钟通气量有关吗？（进行假设检验，检验 CO2 的斜率参数是否为 0。）
- 呼吸空气中含 15% 氧气和 5% 二氧化碳的所有崖沙燕雏鸟的平均每分钟通气量是多少？（计算并解释均值响应的置信区间。）

下面是请 Minitab 估计上述多元回归模型时得到的输出：

#### 回归分析：Vent 对 O2、CO2

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 2 | 1061819 | 530909 | 21.44 | 0.000 |
| O2 | 1 | 17045 | 17045 | 0.69 | 0.408 |
| CO2 | 1 | 1044773 | 1044773 | 42.19 | 0.000 |
| Error | 117 | 2897566 | 24766 |  |  |
| Lack-of-Fit | 17 | 91284 | 5370 | 0.19 | 1.000 |
| Pure Error | 100 | 205172 | 18063 |  |  |
| Total | 119 | 3959385 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 157.371 | 26.82% | 25.57% | 22.78% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 86 | 106 | 0.81 | 0.419 |  |
| O2 | -5.33 | 6.42 | -0.83 | 0.408 | 1.00 |
| CO2 | 31.10 | 4.79 | 6.50 | 0.000 | 1.00 |


#### 回归方程

Vent = 86 - 5.33 O2 + 31.10 CO2

我们从 Minitab 输出中学到了什么？

- 考虑氧气和二氧化碳的百分比后，每分钟通气量的变异仅减少了 26.82%。
- 系数表中 *t* 检验的 *P* 值表明，二氧化碳水平的斜率参数（*P* < 0.001）显著不同于 0，而氧气水平的斜率参数（*P* = 0.408）则不显著。这个结论似乎与上面的散点图矩阵和三维图一致吗？是的！
- 方差分析 *F* 检验的 *P* 值（*P* < 0.001）表明，包含氧气和二氧化碳水平的模型比不考虑这两个预测变量更有助于预测每分钟通气量。（再说一次，*F* 检验并不告诉我们包含这两个预测变量的模型是**最佳**模型！首先，我们还没有进行任何模型检查！）

{{< reader-block "Note" "译者注" >}}
原文地下空气质量例子的纯误差平方和及均方分别列为 205172 和 18063。用原始数据按相同预测变量取值分组复算，分别约为 2806282.67 和 28062.83。
{{< /reader-block >}}

## 5.3 多元线性回归模型

### 总体模型的记号

- 将一个 *y* 变量与 *p* -1 个 *x* 变量联系起来的多元线性回归总体模型写为

$$
\begin{equation} y_{i}=\beta_{0}+\beta_{1}x_{i,1}+\beta_{2}x_{i,2}+\ldots+\beta_{p-1}x_{i,p-1}+\epsilon_{i}. \end{equation}
$$

- 我们假定 $\epsilon_{i}$ 服从均值为 0、方差恒为 $\sigma^{2}.$ 的正态分布。这些假设与一个 *x* 变量的简单回归中使用的假设相同。
- 下标 *i* 指总体中的第 $i^{\textrm{th}}$ 个个体或单位。在 *x* 变量的记号中，*i* 后面的下标仅表示它是哪个 *x* 变量。
- “多元线性回归”中的“线性”一词指模型对参数 $\beta_0, \beta_1, \ldots, \beta_{p-1}.$ 是线性的。这只是说，每个参数乘以一个 *x* 变量，而回归函数是这些“参数乘以 *x* 变量”项的和。每个 *x* 变量可以是预测变量，也可以是预测变量的变换（例如一个预测变量的平方，或两个预测变量相乘）。允许这样的非线性变换，使多元线性回归模型能够表示响应变量与预测变量之间的非线性关系。第 9 课将进一步探讨预测变量的变换。注意，即使 $\beta_0$ 也表示一个“参数乘以 *x* 变量”项，只要将与 $\beta_0$ 相乘的 *x* 变量视为常数函数“1”。
- 模型包含 p-1 个 x 变量，但有 p 个回归参数（beta），这是因为有截距项 $\beta_0.$

#### 模型参数的估计

- $\beta$ 参数的估计值是使样本误差平方和最小的那些值。下一节关于矩阵记号的内容将给出其精确公式。
- 用字母 *b* 表示 $\beta$ 参数的样本估计值。因此 $b_{0}$ 是 $\beta_{0},$ 的样本估计值，$b_{1}$ 是 $\beta_{1},$ 的样本估计值，依此类推。
- $\textrm{MSE}=\frac{\textrm{SSE}}{n-p}$ 估计误差方差 $\sigma^{2},$。公式中，*n* = 样本量，*p* = 模型中 $\beta$ 参数的个数（包括截距），$\textrm{SSE}$ = 误差平方和。注意，对于简单线性回归，*p* = 2。这样便得到我们在一个预测变量的情形下引入的 MSE 公式。
- $S=\sqrt{MSE}$ 估计 $\sigma$，称为*回归标准误*或*残差标准误*。
- 有两个预测变量时，估计回归方程给出一个平面（简单线性回归中则是一条直线）。预测变量超过两个时，估计回归方程给出一个超平面。

### 模型参数的解释

- 每个 $\beta$ 参数表示在所有其他预测变量保持不变时，相关预测变量每增加一个单位，响应均值 E(*y*) 的变化。
- 例如，当 $x_2,$ $x_3,$ …，$x_{p-1}$ 保持不变时，$\beta_1$ 表示 $x_1$ 每增加一个单位，响应均值 E(*y*) 的估计变化。
- 截距项 $\beta_0,$ 表示所有预测变量 $x_1,$ $x_2,$ …，$x_{p-1},$ 均为零时响应均值 E(*y*) 的估计值（这可能有实际意义，也可能没有）。

#### 预测值与残差

- **预测值**计算为 $\hat{y}_{i}=b_{0}+b_{1}x_{i,1}+b_{2}x_{i,2}+\ldots+b_{p-1}x_{i,p-1},$ 其中 *b* 值来自统计软件，*x* 值由我们指定。
- **残差**（**误差**）项计算为 $e_{i}=y_{i}-\hat{y}_{i},$ 即 *y* 的实际值与预测值之差。
- **残差（纵轴）对预测值（横轴）的图**理想情况下应类似一条水平随机带。偏离这种形态表明模型和／或数据存在困难。
- 其他残差分析可以完全按照简单回归中的方式进行。例如，我们可能希望检查残差的正态概率图（QQ 图）。还可以考虑分别绘制残差对每个 *x* 变量的图。这可能帮助我们识别曲率或非恒定方差的来源。第 7 课将进一步探讨这一点。

### 方差分析表

| Source | df | SS | MS | F |
| --- | --- | --- | --- | --- |
| Regression | p - 1 | SSR | MSR = SSR / (p - 1) | MSR / MSE |
| Error | n - p | SSE | MSE = SSE / (n - p) |  |
| Total | n - 1 | SSTO |  |  |


### 决定系数、R 平方和调整后的 R 平方

- 与简单线性回归一样，$R^2=\frac{SSR}{SSTO}=1-\frac{SSE}{SSTO},$ 表示由含预测变量 $x_1, x_2, ....$ 的多元线性回归模型“解释”的 *y* 的变异（围绕其均值）的比例。
- 如果从含一个预测变量 $x_1,$ 的简单线性回归模型开始，再加入第二个预测变量 $x_2,$ 则 $SSE$ 将减少（或保持不变），而 $SSTO$ 保持不变，因此 $R^2$ 将增加（或保持不变）。换言之，随着更多预测变量加入多元线性回归模型，$R^2$ 总会增加（或保持不变），*即使加入的预测变量与响应变量无关*。因此，仅凭 *R²* 无法帮助我们确定哪些预测变量应纳入模型，哪些应排除。
- 另一种指标，调整后的 $R^2,$ 并不一定随着加入更多预测变量而增加，可以帮助我们确定哪些预测变量应纳入模型，哪些应排除。调整后的 $R^2=1-\left(\frac{n-1}{n-p}\right)(1-R^2),$ 虽然没有实际解释，却有助于这样的模型建立。简单来说，比较用于预测同一响应变量的两个模型时，我们一般更喜欢调整后 *R²* 较高的模型。更多细节见第 10 课。

### 各变量的显著性检验

在多元回归模型中，我们可能想知道某个 *x* 变量是否对模型有用。也就是说，在模型中存在其他 *x* 变量的情况下，某个 *x* 变量是否有助于预测或解释 *y* 变量？例如，假设模型中有三个 *x* 变量。模型的一般结构可以是

$$
\begin{equation} y=\beta _{0}+\beta _{1}x_{1}+\beta_{2}x_{2}+\beta_{3}x_{3}+\epsilon. \end{equation}
$$

例如，要确定变量 $x_{1}$ 在此模型中是否是有用的预测变量，我们可以检验

$$
\begin{align*} \nonumber H_{0}&\colon\beta_{1}=0 \\ \nonumber H_{A}&\colon\beta_{1}\neq 0 \end{align*}
$$

如果上述零假设成立，那么改变 $x_{1}$ 的值不会改变 *y*，因此 *y* 与 $x_{1}$ 不存在线性关系（考虑 $x_2$ 和 $x_3$ 后）。模型中仍保留变量 $x_{2}$ 和 $x_{3}$。当我们不能拒绝上述零假设时，应当说，在变量 $x_{2}$ 和 $x_{3}$ 仍保留在模型中的条件下，模型不需要变量 $x_{1}$。一般而言，多元回归中斜率的解释可能很棘手。预测变量之间的相关性可能使斜率值与分别进行简单回归时的值大不相同。

为进行检验，统计软件将报告模型中所有系数的 *p* 值。每个 *p* 值都基于如下计算的 *t* 统计量

$$
t^{*}=\dfrac{ (\text{sample coefficient} - \text{hypothesized value})}{\text{standard error of sample coefficient}}
$$

对上面的例子，*t* 统计量为：

$$
\begin{equation*} t^{*}=\dfrac{b_{1}-0}{\textrm{se}(b_{1})}=\dfrac{b_{1}}{\textrm{se}(b_{1})}. \end{equation*}
$$

注意，假设值通常就是 0，因此公式中的这一部分常被省略。

多元线性回归涉及多个预测变量，因此对各变量进行检验可能很快变得复杂。例如，假设我们对两个预测变量（如 $x_1$ 和 $x_2,$）分别进行检验，且两个检验的 p 值都很高。一个检验表明，在包含其他所有预测变量的模型中不需要 $x_1$，另一个检验表明，在包含其他所有预测变量的模型中不需要 $x_2$。但这不一定意味着在包含其他所有预测变量的模型中，$x_1$ 和 $x_2$ **两者**都不需要。结果很可能是从模型中去掉 $x_1$ 或 $x_2$ 中的一个会更好，却不能同时去掉两个。那么我们如何确定该怎么做？第 6 课将进一步探讨这个问题。

[视频 5.1 多元线性回归例子](https://www.youtube.com/embed/nPOx_pJqBQc)

## 5.4 多元回归模型的矩阵形式

**注意！** 对于修完 STAT 501 后将继续学习统计学的学生，本课这一部分最为重要。在本课程的其余部分，我们很少使用这些材料。不过，对于计划修读 STAT 502、503、504 或 505 的学生，它尤为重要。

### 多元回归模型的矩阵形式

在多元回归中，由于预测变量的数量可能很大，用矩阵定义回归模型并进行后续分析会更有效率。这里我们回顾基本的矩阵代数，并学习一些较重要的多元回归公式的矩阵形式。

像往常一样，先从简单情形开始。考虑以下简单线性回归函数：

$$
y_i=\beta_0+\beta_1x_i+\epsilon_i \;\;\;\;\;\;\; \text {for } i=1, ... , n
$$

如果实际令 *i* = 1, …, *n*，就会得到 *n* 个方程：

$$
\begin{align}\
y_1 & =\beta_0+\beta_1x_1+\epsilon_1 \\\
y_2 & =\beta_0+\beta_1x_2+\epsilon_2 \\\
\vdots \\\
y_n & = \beta_0+\beta_1x_n+\epsilon_n\
\end{align}
$$

把它们全部写出来可真没效率！你可以看到，里面出现了某种规律。利用这一规律，我们可以改用矩阵记号来表示上面的简单线性回归函数：

$$
\underbrace{\begin{bmatrix}\
y_1\\\
y_2\\\
\vdots\\ y_n\
\end{bmatrix}}_{\textstyle \begin{gathered}Y\end{gathered}}=\underbrace{\begin{bmatrix}\
1 & x_1\\\
1 & x_2\\\
\vdots &\vdots\\1&x_n\
\end{bmatrix}}_{\textstyle \begin{gathered}X\end{gathered}} \underbrace{\begin{bmatrix}\
\beta_0 \\\
\beta_1\\\
\end{bmatrix}}_{\textstyle \begin{gathered}\beta\end{gathered}}+\underbrace{\begin{bmatrix}\epsilon_1\\ \epsilon_2\\ \vdots\\ \epsilon_n \end{bmatrix}}_{\textstyle \begin{gathered}\epsilon\end{gathered}}
$$

也就是说，使用矩阵记号，我们的简单线性回归函数可以简化为一个简短的陈述，无须写出这 *n* 个方程：

$$
Y=X\beta+\epsilon
$$

那么，这个陈述是什么意思呢？答案如下。

- **X** 是一个 *n* × 2 **矩阵**。
- **Y** 是一个 *n* × 1 **列向量**，$\boldsymbol\beta$ 是一个 2 × 1 列向量，$\epsilon$ 是一个 *n* × 1 列向量。
- 矩阵 **X** 和向量 $\boldsymbol{\beta}$ 使用**矩阵乘法**的技巧相乘。
- 然后使用**矩阵加法**的技巧，将向量 **X**$\boldsymbol{\beta}$ 与向量 $\epsilon$ 相加。

如果你从未学过矩阵代数，这些话可能毫无意义——或者你学过，却全忘了！那么，先快速回顾一下基础知识。

#### 矩阵的定义

一个 ***r* × *c* 矩阵**是由符号或数字组成的矩形数组，排列成 *r* 行和 *c* 列。矩阵几乎总是用一个粗体大写字母表示。

这里有三个简单矩阵的例子。矩阵 **A** 是一个包含数字的 2 × 2 **方阵**：

$$
A=\begin{bmatrix}\
1&2 \\\
6 & 3\
\end{bmatrix}
$$

矩阵 **B** 是一个包含数字的 5 × 3 矩阵：

$$
B=\begin{bmatrix}\
1 & 80 &3.4\\\
1 & 92 & 3.1\\\
1 & 65 &2.5\\\
1 &71 & 2.8\\\
1 & 40 & 1.9\
\end{bmatrix}
$$

而矩阵 **X** 是一个 6 × 3 矩阵，包含一列 1 和两列不同的 *x* 变量：

$$
X=\begin{bmatrix}\
1 & x_{11}&x_{12}\\\
1 & x_{21}& x_{22}\\\
1 & x_{31}&x_{32}\\\
1 &x_{41}& x_{42}\\\
1 & x_{51}& x_{52}\\\
1 & x_{61}& x_{62}\
\end{bmatrix}
$$

### 向量和标量的定义

#### 列向量

**列向量**是一个 *r* × 1 矩阵，即只有一列的矩阵。向量通常用一个粗体小写字母表示。以下向量 ***q*** 是一个包含数字的 3 × 1 列向量：

$$
q=\begin{bmatrix}\
    2\\\
    5\\\
    8\end{bmatrix}
$$

#### 行向量

**行向量**是一个 1 × *c* 矩阵，即只有一行的矩阵。向量 ***h*** 是一个包含数字的 1 × 4 行向量：

$$
h=\begin{bmatrix}\
    21 &46 & 32 & 90\
    \end{bmatrix}
$$

#### 标量

一个 1 × 1 的“矩阵”称为**标量**，但它只是一个普通的数，例如 29 或 *σ*²。

### 矩阵乘法

回想一下，回归函数中出现的 $\boldsymbol{X\beta}$：

$$
Y=X\beta+\epsilon
$$

就是矩阵乘法的一个例子。这里有一些限制——任意两个矩阵不能随便相乘。**只有当**第一个矩阵的列数等于第二个矩阵的行数时，**两个矩阵才能相乘**。然后，相乘所得矩阵的：

- 行数等于第一个矩阵的行数，且
- 列数等于第二个矩阵的列数。

例如，若 **A** 是 2 × 3 矩阵，**B** 是 3 × 5 矩阵，则矩阵乘法 **AB** 可行。所得矩阵 **C** = **AB** 有 2 行 5 列。也就是说，**C** 是 2 × 5 矩阵。注意，矩阵乘法 **BA** 不可行。

再举一例，若 ***X*** 是 *n* × *p* 矩阵，$\boldsymbol{\beta}$ 是 *p* × 1 列向量，则矩阵乘法 $\boldsymbol{X\beta}$ 可行。所得矩阵 $\boldsymbol{X\beta}$ 有 *n* 行 1 列。也就是说，$\boldsymbol{X\beta}$ 是一个 *n* × 1 列向量。

好了，既然知道了何时可以将两个矩阵相乘，那么怎样相乘呢？下面是用 **A** 乘以 **B** 得到 **C = AB** 的基本规则：

**C** 的第 *i* 行第 *j* 列的元素，是 **A** 的第 *i* 行与 **B** 的第 *j* 列的**内积**——即对应元素相乘再相加。

例如：

$$
C=AB=\begin{bmatrix}\
1&9&7 \\\
8&1&2\
\end{bmatrix}\begin{bmatrix}\
3&2&1&5 \\\
5&4&7&3 \\\
6&9&6&8\
\end{bmatrix}=\begin{bmatrix}\
90&101&106&88 \\\
41&38&27&59\
\end{bmatrix}
$$

也就是说，**C** 的**第一行**、**第一列**的元素，记作 $c_{11},$ 可由下式得到：

$$
c_{11}=1(3)+9(5)+7(6)=90
$$

而 **C** 的**第一行**、**第二列**的元素，记作 $c_{12},$ 可由下式得到：

$$
c_{12}=1(2)+9(4)+7(9)=101
$$

而 **C** 的**第二行**、**第三列**的元素，记作 $c_{23},$ 可由下式得到：

$$
c_{23}=8(1)+1(7)+2(6)=27
$$

你可以自行验证 **C** 的其余五个元素是否计算正确。

#### 矩阵加法

回想一下，回归函数中出现的 $\mathbf{X\boldsymbol{\beta}}$ + $\epsilon$：

$$
Y=X\beta+\epsilon
$$

就是矩阵加法的一个例子。同样，这里有一些限制——任意两个矩阵不能随便相加。**只有当**两个矩阵的行数和列数都相同时，**两个矩阵才能相加**。然后，将两个矩阵的对应元素直接相加。也就是说：

- 将第一个矩阵第一行第一列的元素与第二个矩阵第一行第一列的元素相加。
- 将第一个矩阵第一行第二列的元素与第二个矩阵第一行第二列的元素相加。
- 依此类推。

例如：

$$
C=A+B=\begin{bmatrix}\
2&4&-1\\\
1&8&7\\\
3&5&6\
\end{bmatrix}+\begin{bmatrix}\
7 & 5 & 2\\\
9 & -3 & 1\\\
2 & 1 & 8\
\end{bmatrix}=\begin{bmatrix}\
9 & 9 & 1\\\
10 & 5 & 8\\\
5 & 6 & 14\
\end{bmatrix}
$$

也就是说，**C** 的**第一行**、**第一列**的元素，记作 $c_{11},$ 可由下式得到：

$$
c_{11}=2+7=9
$$

而 **C** 的**第一行**、**第二列**的元素，记作 $c_{12},$ 可由下式得到：

$$
c_{12}=4+5=9
$$

你可以自行验证 **C** 的其余七个元素是否计算正确。

### 矩阵记号下的最小二乘估计

现在说到关键了：可以证明，包含回归函数的 *p* 个参数估计值的 *p* × 1 向量等于：

$$
\begin{bmatrix}\
b_0 \\\
b_1 \\\
\vdots \\\
b_{p-1}\
\end{bmatrix} = (X^{'}X)^{-1}X^{'}Y
$$

其中：

- (**X**’**X**)^(-1) 是 **X**’**X** 矩阵的**逆**，且
- **X**’ 是 **X** 矩阵的**转置**。

和之前一样，如果你从未学过矩阵代数，这些话可能毫无意义——或者你学过，却全忘了！我们来回顾矩阵的逆和转置。

#### 矩阵转置的定义

矩阵 **A** 的**转置**是一个矩阵，记作 **A’** 或 $A_{T},$ 它的行是 **A** 的列，它的列是 **A** 的行——顺序均保持不变。例如，3 × 2 矩阵 **A** 的转置：

$$
A=\begin{bmatrix}\
     1&5 \\\
     4&8 \\\
     7&9\
    \end{bmatrix}
$$

是 2 × 3 矩阵 **A**’：

$$
A^{'}=A^T=\begin{bmatrix}\
     1& 4 & 7\\\
    5 & 8 & 9 \end{bmatrix}
$$

而由于简单线性回归中的 ***X*** 矩阵为：

$$
X=\begin{bmatrix}\
    1 & x_1\\\
    1 & x_2\\\
    \vdots & \vdots\\\
    1 & x_n\
    \end{bmatrix}
$$

简单线性回归中的 **X**’**X** 矩阵必为：

$$
X^{'}X=\begin{bmatrix}\
    1 & 1 & \cdots & 1\\\
    x_1 & x_2 & \cdots & x_n\
    \end{bmatrix}\begin{bmatrix}\
    1 & x_1\\\
    1 & x_2\\\
    \vdots & x_n\\ \
    1& \
    \end{bmatrix}=\begin{bmatrix}\
    n & \sum_{i=1}^{n}x_i \\\
    \sum_{i=1}^{n}x_i & \sum_{i=1}^{n}x_{i}^{2}\
    \end{bmatrix}
$$

#### 单位矩阵的定义

*n* × *n* 的方形单位矩阵记作 $I_{n},$ 它的对角线元素为 1，其余元素为 0。例如，2 × 2 单位矩阵为：

$$
I_2=\begin{bmatrix}\
    1 & 0\\\
    0 & 1\
    \end{bmatrix}
$$

单位矩阵所起的作用与普通算术中的数字 1 相同：

$$
\begin{bmatrix}\
9 & 7\\\
4& 6\
\end{bmatrix}\begin{bmatrix}\
1 & 0\\\
0 & 1\
\end{bmatrix}=\begin{bmatrix}\
9& 7\\\
4& 6\
\end{bmatrix}
$$

也就是说，一个矩阵乘以单位矩阵，得到的还是原来的矩阵。

#### 矩阵逆的定义

方阵（！！）**A** 的**逆** $A^{-1}$ 是满足下式的唯一矩阵：

$$
A^{-1}A = I = AA^{-1}
$$

也就是说，**A** 的逆是矩阵 $A^{-1}$，将它与 **A** 相乘就得到单位矩阵 ***I***。注意，我在第一句里加上（！！）可不只是为了俏皮。只有方阵才存在逆！

求逆实在是一件繁琐的事。好消息是，我们总会让计算机替我们求逆。事实上，我们甚至不会知道 Minitab 在幕后求逆！

**例 5.3（肥皂泡沫）** 唉！这么多定义！我们看一个例子，确认最小二乘估计值确实由以下矩阵公式得到：

$$
b=\begin{bmatrix}\
b_0\\\
b_1\\\
\vdots\\\
b_{p-1}\
\end{bmatrix}=(X^{'}X)^{-1}X^{'}Y
$$

考虑[肥皂泡沫数据集](https://online.stat.psu.edu/stat501/Data_files/soapsuds.txt)中的数据，其中记录了标准洗碗盆内使用不同量肥皂（*x* = *soap*，单位为克）时的泡沫高度（*y* = *suds*）（Draper 和 Smith，1998，第 108 页）。使用 Minitab 对这些数据拟合简单线性回归模型，得到：

#### 回归方程

suds = -2.68 + 9.500 soap

看看能否用上述矩阵公式得到相同答案。我们之前已经证明：

$$
X^{'}X=\begin{bmatrix}\
n & \sum_{i=1}^{n}x_i \\\
\sum_{i=1}^{n}x_i & \sum_{i=1}^{n}x_{i}^{2}\
\end{bmatrix}
$$

使用 Minitab 的计算器功能，我们可以轻松计算这个公式的某些部分：

| $x_i(soap)$ | $y_i(suds)$ | $x_i\cdot y_i(soap\cdot(suds))$ | $x_i^2(soap)^2$ |
| --- | --- | --- | --- |
| 4.0 | 33 | 132.0 | 16.00 |
| 4.5 | 42 | 189.0 | 20.25 |
| 5.0 | 45 | 225.0 | 25.00 |
| 5.5 | 51 | 280.5 | 30.25 |
| 6.0 | 53 | 318.0 | 36.00 |
| 6.5 | 61 | 396.5 | 42.25 |
| 7.0 | 62 | 434.0 | 49.00 |
| 38.5 | 347 | 1975.0 | 218.75 |

也就是说，2 × 2 矩阵 **X**’**X** 为：

$$
X'X = \begin{bmatrix}
    \phantom{00}7 & \phantom{00}38.5 \\
    38.5 & 218.75
\end{bmatrix}
$$

而 2 × 1 列向量 **X**’**Y** 为：

$$
X^{'}Y=\begin{bmatrix}\
\sum_{i=1}^{n}y_i\\\
\sum_{i=1}^{n}x_iy_i\
\end{bmatrix}=\begin{bmatrix}\
347\\\
1975\
\end{bmatrix}
$$

这样，我们已经求出了 **X**’**X** 和 **X**’**Y**。现在只需求出逆 $(\boldsymbol{X}'\boldsymbol{X})^-1.$ 如前所述，手工求逆十分繁琐。让计算机软件替我们做这些繁琐工作，可以得出 **X**’**X** 的逆为：

$$
(X^{'}X)^{-1}=\begin{bmatrix}\
\phantom{000}4.4643 & -0.78571\\\
-0.78571& \phantom{00}0.14286\
\end{bmatrix}
$$

现在把所有结果放在一起，得到最小二乘估计值：

$$
b=(X^{'}X)^{-1}X^{'}Y=\begin{bmatrix}\
\phantom{000}4.4643 & -0.78571\\\
-0.78571& \phantom{00}0.14286\
\end{bmatrix}\begin{bmatrix}\
\phantom{0}347\\\
1975\
\end{bmatrix}=\begin{bmatrix}\
-2.67\\\
\phantom{000}9.51\
\end{bmatrix}
$$

也就是说，估计截距 $b_{0}$ = -2.67，估计斜率 $b_{1}$ = 9.51。啊哈！我们的估计值与 Minitab 报告的相同：

#### 回归方程

suds = -2.68 + 9.500 soap

在舍入误差范围内！

### 多元线性回归的进一步矩阵结果

课程教材的第 5 章以及第 6 章的前六节进一步讨论了线性回归的矩阵形式，包括拟合值、残差、平方和以及回归参数推断的矩阵记号。许多公式中都出现的一个重要矩阵是所谓的“帽子矩阵”，$H = X(X^{'}X)^{-1}X^{'}$，因为它给 $Y$ 戴上了帽子！

#### 线性相关

这里还有一个非常关键的主题需要讨论，那就是线性相关。我们说矩阵 ***A*** 的列：

$$
A=\begin{bmatrix}\
1& 2 & 4 &1 \\\
2 & 1 & 8 & 6\\\
3 & 6 & 12 & 3\
\end{bmatrix}
$$

是**线性相关的**，因为（至少）有一列可以写成另一列的线性组合，即第三列是第一列的 4 倍。如果没有任何一列可以写成其他列的线性组合，那么我们说这些列是**线性无关的**。

遗憾的是，线性相关并不总是显而易见的。例如，以下矩阵 ***A*** 的列：

$$
A=\begin{bmatrix}\
1& 4 & 1 \\\
2 & 3 & 1\\\
3 & 2 & 1\
\end{bmatrix}
$$

是线性相关的，因为第一列加第二列等于第三列的 5 倍。

那么，我们为什么要关心线性相关呢？因为只有当方阵的列线性无关时，它的逆才存在。由于回归估计向量 ***b*** 依赖于 $\left(X^{'}X\right)^{-1},$ 如果 ***X*** 的某些列线性相关，参数估计值 $b_{0},$ $b_{1},$ 等就无法唯一确定！也就是说，如果你的 ***X*** 矩阵的列——即两个或更多预测变量——线性相关（或接近线性相关），那么在尝试估计回归方程时就会遇到麻烦。

例如，假设出于某种奇怪的原因，我们在[肥皂泡沫数据集](https://online.stat.psu.edu/stat501/Data_files/soapsuds.txt)中将预测变量 *soap* 乘以 2。也就是说，我们会有两个预测变量，叫作 *soap1*（原来的 *soap*）和 *soap2*（原来 soap 的 2 倍）：

| soap1 | soap2 | suds |
| --- | --- | --- |
| 4.0 | 8 | 33 |
| 4.5 | 9 | 42 |
| 5.0 | 10 | 45 |
| 5.5 | 11 | 51 |
| 6.0 | 12 | 53 |
| 6.5 | 13 | 61 |
| 7.0 | 14 | 62 |

如果尝试用 $x_{1}$ = *soap1* 和 $x_{2}$ = *soap2* 对 *y* = *suds* 进行回归，就会看到 Minitab 报出问题：

- soap2 与其他 X 变量高度相关
- soap2 已从方程中移除

回归方程为 suds = -2.68 + 9.50 soap1

简而言之，第一个教训是“不要以使预测变量完全相关的方式收集数据”。第二个教训是“如果软件包报告有关预测变量之间高度相关的错误消息，那么就想想线性相关以及如何消除它”。

## 5.5 更多示例

**例 5.4（糕点甜度数据示例）** 为评估糕点的含水量和甜度如何影响品尝者对产品的评分，进行了一项设计试验（[糕点数据集](https://online.stat.psu.edu/stat501/Data_files/pastry.txt)）。试验研究四个含水量水平与两个甜度水平的八种可能组合。每种组合制备两份糕点并评分，因此总样本量为 *n* = 16。*y* 变量是糕点评分。两个 *x* 变量是含水量和甜度。*x* 变量的取值（及样本量）经过设计，使两个 *x* 变量不相关。

#### 相关系数：含水量、甜度

含水量与甜度的 Pearson 相关系数 = 0.000

P 值 = 1.000

含水量对甜度（两个 *x* 变量）的图如下。

{{< reader-figure src="stat501-l05-fig-scattersweetvsmoist-1.png" alt="图 5.4 含水量对甜度散点图" caption="图 5.4 含水量对甜度散点图" >}}

注意，各点位于矩形网格上，因此两个变量的相关系数为 0。（请注意，实际上网格的每个位置都有 2 个观测值，这一点在图上看不出来！）

下图展示两个 *x* 变量如何影响糕点评分。

{{< reader-figure src="stat501-l05-fig-scattermoistvsrating-1.png" alt="图 5.5 评分对含水量散点图" caption="图 5.5 评分对含水量散点图" >}}

评分与含水量之间存在线性关系，同时也存在甜度差异。以下输出给出三种不同回归的 Minitab 结果，分别是对每个 *x* 变量单独进行的简单回归，以及同时包含两个 *x* 变量的多元回归。

#### 回归分析： 评分 对 含水量

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 1566.45 | 1566.45 | 54.75 | 0.000 |
| Moisture | 1 | 166.45 | 1566.45 | 54.75 | 0.000 |
| Error | 14 | 400.55 | 28.61 |  |  |
| Lack-of-Fit | 2 | 15.05 | 7.52 | 0.23 | 0.795 |
| Pure Error | 12 | 385.50 | 32.13 |  |  |
| Total | 15 | 1967.00 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 5.34890 | 79.64% | 78.18% | 72.71% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 5077 | 4.39 | 11.55 | 0.000 |  |
| Moisture | 4.425 | 0.598 | 7.40 | 0.000 | 1.00 |


#### 回归方程

Rating = 50.77 + 4.425 Moisture

{{< reader-block "Note" "译者注" >}}
原文此处有两处印误：系数表中的截距为 5077，回归方程则为 50.77；同节“评分对含水量”的方差分析表中，Moisture 行的 Adj SS 印作 166.45，但同行 Adj MS 与 Regression 行的 Adj SS 均为 1566.45。按本页官方数据复算，Moisture 的 Adj SS 为 1566.45，故 166.45 应为此值的笔误。以上表内原值均照录。
{{< /reader-block >}}

#### 回归分析： 评分 对 甜度

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 306.3 | 306.3 | 2.58 | 0.130 |
| Sweetness | 1 | 306.3 | 306.3 | 2.58 | 0.130 |
| Error | 14 | 1660.8 | 118.6 |  |  |
| Total | 15 | 1967.0 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 10.8915 | 15.57% | 9.54% | 0.00% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 68.63 | 8.61 | 7.97 | 0.000 |  |
| Sweetness | 4.38 | 2.72 | 1.61 | 0.130 | 1.00 |


#### 回归方程

Rating = 68.63 + 4.38 Sweetness

#### 回归分析： 评分 对 含水量, 甜度

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 2 | 1872.70 | 936.35 | 129.08 | 0.000 |
| Moisture | 1 | 1566.45 | 1566.45 | 215.95 | 0.000 |
| Sweetness | 1 | 306.25 | 306.25 | 42.22 | 0.000 |
| Error | 13 | 94.30 | 7.25 |  |  |
| Lack-of-Fit | 5 | 37.30 | 7.46 | 1.05 | 0.453 |
| Pure Error | 8 | 57.00 | 7.13 |  |  |
| Total | 15 | 1967.00 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 2.69330 | 95.21% | 94.47% | 92.46% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 37.65 | 3.00 | 12.57 | 0.000 |  |
| Moisture | 4.425 | 0.301 | 14.70 | 0.000 | 1.00 |
| Sweetness | 4.375 | 0.673 | 6.50 | 0.000 | 1.00 |


#### 回归方程

Rating = 37.65 + 4.425 Moisture + 4.375 Sweetness

结果中有三个重要特点值得注意。

1. 在简单回归和多元回归中，**Moisture** 所乘的样本系数均为 4.425。**Sweetness** 所乘的样本系数在两种回归中均为 4.375。这种结果通常不会出现。此处之所以出现，是因为 **Moisture** 与 **Sweetness** 不相关，因此估计的斜率彼此独立。对大多数观测研究而言，预测变量通常相关，多元线性回归模型中的斜率估计与简单线性回归模型中相应的斜率估计并不一致。
2. 多元回归的 $R^{2}$ 为 95.21%，等于两个简单回归的 $R^{2}$ 值（79.64% 和 15.57%）之和。同样，只有当 *x* 变量不相关时才会发生这种情况。
3. 变量 **Sweetness** 在简单回归中不具有统计显著性（*p* = 0.130），在多元回归中却具有统计显著性。这是进行多元回归的一个好处。将两个变量都纳入方程后，残差的标准差大幅减小（注意 **S** 值）。这又减小了系数的标准误，从而得到更大的 *t* 值和更小的 *p* 值。

（数据来源：Kutner、Neter 和 Nachtsheim，*Applied Regression Models*，第 4 版。）

**例 5.5（女性统计学学生）** 数据来自加州大学戴维斯分校统计学课堂上的 *n* = 214 名女性（[统计学女性学生数据集](https://online.stat.psu.edu/stat501/Data_files/stat_females.txt)）。变量为 *y* = 学生自报身高，$x_{1}$ = 学生估计的母亲身高，$x_{2}$ = 学生估计的父亲身高。所有身高均以英寸为单位。下列散点图分别绘出每位学生的身高对母亲身高，以及学生身高对父亲身高。

{{< reader-figure src="stat501-l05-fig-htvsmomdadht-1.png" alt="图 5.6 学生身高对父母身高散点图" caption="图 5.6 学生身高对父母身高散点图" >}}

两图均显示中等程度的正相关，呈直线趋势，没有明显离群值。

### 解释

Minitab 输出的前两行表明，样本多元回归方程为预测学生身高 = 18.55 + 0.3035 × 母亲身高 + 0.3879 × 父亲身高。

### 回归分析： Height 对 momheight, dadheight

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-value |
| --- | --- | --- | --- | --- | --- |
| Regression | 2 | 666.1 | 333.074 | 80.73 | 0.000 |
| momheight | 1 | 128.1 | 128.117 | 31.05 | 0.000 |
| dadheight | 1 | 278.5 | 278.488 | 67.50 | 0.000 |
| Error | 211 | 870.5 | 4.126 |  |  |
| Lack-of-Fit | 101 | 446.3 | 4.419 | 1.15 | 0.242 |
| Pure Error | 110 | 424.2 | 3.857 |  |  |
| Total | 213 | 1536.6 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 2.03115 | 43.35% | 42.81% | 41.58% |


#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 18.55 | 3.69 | 5.02 | 0.000 |  |
| momheight | 0.3035 | 0.0545 | 5.57 | 0.000 | 1.19 |
| dadheight | 0.3879 | 0.0472 | 8.22 | 0.000 | 1.19 |


#### 回归方程

Rating = 18.55 + 0.3035 momheight + 0.3879 dadheight

{{< reader-block "Note" "译者注" >}}
原方程左侧写作 Rating，本例中的响应变量实际为学生身高。
{{< /reader-block >}}

使用该方程进行预测时，代入父母身高的指定值。

我们可以像解释简单线性回归模型那样解释“斜率”，但必须加上其他变量取值保持不变的约束。例如，

- 父亲身高保持不变时，母亲身高每增加 1 英寸，学生的平均身高增加 0.3035 英寸。
- 母亲身高保持不变时，父亲身高每增加 1 英寸，学生的平均身高增加 0.3879 英寸。
- 两个 *x* 变量的 *p* 值表明，学生身高与二者均有显著关系。
- $R^{2}$ = 43.35% 意味着模型（两个 *x* 变量）解释了学生身高观测变异的 43.35%。
- *S* = 2.03115 是回归误差标准差的估计值。粗略地说，它是残差绝对大小的平均值。

{{< reader-block "Note" "译者注" >}}
这里的 *S* 定义为 $\sqrt{SSE/\text{残差自由度}}$，是误差标准差的估计值，并非残差绝对值的算术平均。原文以“average absolute size of a residual”作直观解释，强调残差的一般量级；精确定义仍以上式为准。
{{< /reader-block >}}

### 残差图

与简单回归一样，我们可以使用残差对拟合值图评估假设的有效性。下图显示这些数据的残差图。

{{< reader-figure src="stat501-l05-fig-vsfitsmomdadvsheight-1.png" alt="图 5.7 女性统计学学生数据的残差对拟合值图" caption="图 5.7 女性统计学学生数据的残差对拟合值图" >}}

图形大致符合预期，点随机地形成一条水平带。其他残差分析可以完全按照简单回归的方式进行。例如，我们可能希望查看残差的正态概率图。还可以分别考虑残差对每个 *x* 变量的图。这可能有助于识别曲线关系或方差不恒定的来源。

**例 5.6（医院数据）** 使用美国 *n* = 113 家医院的数据，评估与患者住院期间发生感染的可能性有关的因素。这里的变量为 *y* = 感染风险，$x_{1}$ = 患者平均住院时间，$x_{2}$ = 患者平均年龄，$x_{3}$ = 医院进行 X 射线检查次数的度量（[医院感染数据集](https://online.stat.psu.edu/stat501/Data_files/hospital_infct.txt)）。Minitab 输出如下。

#### 系数

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 1.00 | 1.31 | 0.76 | 0.448 |  |
| Stay | 0.3082 | 0.0594 | 5.19 | 0.000 | 1.23 |
| Age | -0.0230 | 0.0235 | -0.98 | 0.330 | 1.05 |
| Xray | 0.01966 | 0.00576 | 3.41 | 0.001 | 1.18 |


#### 回归方程

InfctRsk = 1.00 + 0.3082 Stay - 0.0230 Age + 0.01966 Xray

本例可以作如下解释：

- 检验 **Age** 所乘系数的 *p* 值为 0.330。因此无法拒绝零假设 $H_0 \colon \beta_{2}$ = 0。在包含 **Stay** 和 **Xrays** 的本模型中，**Age** 不是有用的预测变量。
- 对于 **Stay** 和 **X-rays**，检验其系数的 *p* 值达到统计显著水平，因此二者都是感染风险的有用预测变量（在本模型的范围内！）。
- 我们通常不太关心 Constant 的 *p* 值。它与模型的“截距”有关，通常没有实际意义，也不提供改变某个 *x* 变量可能如何改变 *y* 值的信息。

（数据来源：Kutner、Neter 和 Nachtsheim，*Applied Regression Models*，第 4 版。）

**例 5.7（生理测量数据）** 对 *n* = 20 名个体的样本，我们有 *y* = 体脂、$x_{1}$ = 肱三头肌皮褶厚度、$x_{2}$ = 大腿围、$x_{3}$ = 上臂中部围度的测量值（[体脂数据集](https://online.stat.psu.edu/stat501/Data_files/bodyfat.txt)）。样本系数、MSE（已突出显示）和 $\left(X^{T} X \right)^{−1}$ 的 Minitab 结果如下。

### 回归分析： Bodyfat 对 Triceps, Thigh, Midarm

#### 方差分析

| Source | DF | Adj SS | Adj MS | F-Value | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 3 | 396.985 | 132.328 | 21.52 | 0.000 |
| Triceps | 1 | 12.705 | 12.705 | 2.07 | 0.170 |
| Thigh | 1 | 7.529 | 7.529 | 1.22 | 0.285 |
| Midarm | 1 | 11.546 | 11.546 | 1.88 | 0.190 |
| Error | 16 | 98.405 | 6.150 |  |  |
| Total | 19 | 495.390 |  |  |  |


#### 模型摘要

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 2.47998 | 80.14% | 76.41% | 67.55% |


#### 系数

| Predictor | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 117.1 | 99.8 | 1.17 | 0.258 |  |
| Triceps | 4.33 | 3.02 | 1.44 | 0.170 | 708.84 |
| Thigh | -2.86 | 2.58 | -1.11 | 0.285 | 564.34 |
| Midarm | -2.19 | 1.60 | -1.37 | 0.190 | 104.61 |


#### 回归方程

Bodyfat 117.1 + 4.33 Triceps - 2.86 Thigh - 2.19 Midarm

{{< reader-block "Note" "译者注" >}}
原方程中 Bodyfat 与 117.1 之间缺少等号。
{{< /reader-block >}}

$\left(X^{T} X \right)^{−1}$（手工计算，见下方注释）

| Body Fat Calculations |  |  |  |
| --- | --- | --- | --- |
| 1618.87 | 48.8103 | -41.8487 | -25.7988 |
| 48.81 | 1.4785 | -1.2648 | -0.7785 |
| -41.85 | -1.2648 | 1.0840 | 0.6658 |
| -25.80 | -0.7785 | 0.6658 | 0.4139 |


**注意！** 实际上不必知道如何在 Minitab 中计算这个矩阵。如果你感兴趣，首先在运行回归时，在 Storage 下存储设计矩阵 X。然后选择 Calc > Matrices > Transpose 求 X 的转置，并用一个 M 字母保存所得矩阵。再选择 Calc > Matrices > Arithmetic，将 X 的转置与 X 相乘，再用一个 M 字母保存所得矩阵。然后选择 Calc > Matrices > Invert 求该矩阵的逆，再用一个 M 字母保存所得矩阵。最后选择 Data > Display Data 查看最终矩阵。

将 $\left(X^{T} X \right)^{−1}$ 中的每个元素乘以 MSE，即得到样本系数的方差协方差矩阵。所得矩阵通常记为 $s^{2}$(b) 或 $se^{2}$(b)。因此，Minitab 输出中系数的标准误可如下计算。

- Var( $b_{0}$) = (6.15031)(1618.87) = 9956.55，因此 se( $b_{0}$) = $\sqrt{9956.55}$ = 99.782。
- Var( $b_{1}$) = (6.15031)(1.4785) = 9.0932，因此 se( $b_{1}$) = $\sqrt{9.0932}$ = 3.016。
- Var( $b_{2}$) = (6.15031)(1.0840) = 6.6669，因此 se( $b_{2}$) = $\sqrt{6.6669}$ = 2.582。
- Var( $b_{3}$) = (6.15031)(0.4139) = 2.54561，因此 se( $b_{3}$) = $\sqrt{2.54561}$ = 1.595。

以两个系数 $b_{1 }$ 和 $b_{2}.$ 的协方差和相关系数为例。

- Cov( $b_{1},$ $b_{2}$) = (6.15031)(−1.2648) = −7.7789. 值 -1.2648 位于下列矩阵的第二行第三列 $\left(X^{T} X \right)^{−1}.$ （注意，第一行和第一列给出关于 $b_0,$ 因此第二行给出关于 $b_{1},$ 的信息，依此类推。）
- Corr( $b_{1},$ $b_{2}$) = 协方差除以标准误的乘积 = −7.7789 / (3.016 × 2.582) = −0.999。

这两个样本系数估计值之间极高的相关性源于 Triceps 和 Thigh 变量之间的高度相关。其结果是难以区分这两个变量各自的效应。

如果所有 *x* 变量彼此不相关，那么与 *x* 变量相乘的样本系数两两之间的协方差都等于 0。这意味着一个 beta 的估计不受其他 *x* 变量存在与否的影响。许多试验被设计为具有这一性质。然而，对于观测数据，这种情况很可能不会发生。

（数据来源：Kutner、Neter 和 Nachtsheim，*Applied Regression Models*，第 4 版。）

## 软件帮助 5

以下内容介绍本课各方法的 Minitab 和 R 命令。

### Minitab 帮助 5：多元线性回归

{{< reader-block "Note" "译者注" >}}
原文中的四处页内链接缺少目标。相应的 Minitab 操作见[绘制散点图矩阵](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-simple-matrix-of-scatter-plots)、[线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)、[求样本相关系数](https://online.stat.psu.edu/stat501/Minitab_procedures.html#obtain-a-sample-correlation)和[求基于 F 的 P 值](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-an-f-based-p-value)。
{{< /reader-block >}}

#### 智商与身体特征

- [创建简单散点图矩阵](https://online.stat.psu.edu/stat501/Lesson05.html#create-a-simple-matrix-scatter-plots).
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Lesson05.html#perform-linear-regression-analysis)，变量为 PIQ，预测变量为 Brain, Height 和 Weight。
- 在回归对话框中单击“Options”，选择 Anova 表中的顺序（I 型）平方和或调整（III 型）平方和。

#### 地下空气质量

- [创建简单散点图矩阵.](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-simple-matrix-of-scatter-plots)
- 选择 Graph > 3D Scatterplot (Simple)，创建数据的三维散点图。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Vent，预测变量为 O2 和 CO2。
- 在回归对话框中单击“Options”，选择 Anova 表中的顺序（I 型）平方和或调整（III 型）平方和。

#### 肥皂泡沫示例（使用矩阵）

- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 suds，预测变量为 soap。
- 在回归对话框中单击“Storage”，勾选“Design matrix”以存储设计矩阵 X。
- 为创建 $X^T$，选择 Calc > Matrices > Transpose，在“Transpose from”框中选择“XMAT”，在“Store result in”框中输入“M2”。
- 为计算 $X^{T}X$，选择 Calc > Matrices > Arithmetic，单击“Multiply”，在左侧框中选择“M2”，在右侧框中选择“XMAT”，在“Store result in”框中输入“M3”。选择 Data > Display Data 显示结果。
- 为计算 $X^{T} Y$，选择 Calc > Matrices > Arithmetic，单击“Multiply”，在左侧框中选择“M2”，在右侧框中选择“suds”，在“Store result in”框中输入“M4”。选择 Data > Display Data 显示结果。
- 为计算 $\left(X^{T}X\right)^{-1}\colon$，选择 Calc > Matrices > Invert，在“Invert from”框中选择“M3”，在“Store result in”框中输入“M5”。选择 Data > Display Data 显示结果。
- 为计算 b = $\left(X^{T}X\right)^{-1} X^{T} Y \colon$，选择 Calc > Matrices > Arithmetic，单击“Multiply”，在左侧框中选择“M5”，在右侧框中选择“M4”，在“Store result in”框中输入“M6”。选择 Data > Display Data 显示结果。

#### 糕点甜度

- [求样本相关系数](https://online.stat.psu.edu/stat501/Lesson05.html#obtain-sample-correlation)
- [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot).
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Rating，预测变量为 Moisture 和 Sweetness。
- 在回归对话框中单击“Storage”，勾选“Fits”以存储拟合（预测）值。
- 要创建数据散点图，用甜度标记各点，并用两条线表示各组的拟合回归方程。
  - 选择 Calc > Calculator，在“Store result in variable”框中输入“FITS_2”，在“Expression”框中输入“IF(‘Sweetness’=2,‘FITS’)”。对 FITS_4（Sweetness=4）重复操作。
  - [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，但选择“With Groups”而非“Simple”。选择 Rating 作为“Y variable”，Moisture 作为“X variable”，Sweetness 作为“Categorical variable for grouping”。
  - 选择 Editor > Add > Calculated Line，在“Y column”中选择“FITS_2”，在“X column”中选择“Moisture”。对 FITS_4（Sweetness=4）重复操作。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Rating，预测变量为 Moisture。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Rating，预测变量为 Sweetness。

#### 女性统计学学生

- [创建简单散点图矩阵](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-simple-matrix-of-scatter-plots).
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Height，预测变量为 momheight 和 dadheight。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”（使用普通残差）。

#### 医院感染

- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 InfctRsk，预测变量为 Stay, Age 和 Xray。

#### 生理测量（使用矩阵）

- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 BodyFat，预测变量为 Triceps, Thigh 和 Midarm。
- 在回归对话框中单击“Storage”，勾选“Design matrix”以存储设计矩阵 X。
- 为创建 $X^T$，选择 Calc > Matrices > Transpose，在“Transpose from”框中选择“XMAT”，在“Store result in”框中输入“M2”。
- 为计算 $X^{T} X$，选择 Calc > Matrices > Arithmetic，单击“Multiply”，在左侧框中选择“M2”，在右侧框中选择“XMAT”，在“Store result in”框中输入“M3”。选择 Data > Display Data 显示结果。
- 为计算 $\left(X^{T}X\right)^{-1} \colon$，选择 Calc > Matrices > Invert，在“Invert from”框中选择“M3”，在“Store result in”框中输入“M4”。选择 Data > Display Data 显示结果。

#### 秘鲁人的血压

- 使用 Calc > Calculator 计算 FracLife 变量。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Systol，预测变量为九个预测变量。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Systol，预测变量为四个预测变量。
- [求基于 F 的 P 值](https://online.stat.psu.edu/stat501/Lesson05.html#find-f-based-p-value).

#### 大学生测量数据

- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Height，预测变量为 LeftArm, LeftFoot, HeadCirc 和 nose。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”（使用普通残差）。
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Height，预测变量为 LeftArm 和 LeftFoot。
- [求基于 F 的 P 值](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-an-f-based-p-value).
- [进行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，变量为 Height，预测变量为 LeftFoot。

### R 帮助 5：多元线性回归

{{< reader-figure src="stat501-l01-rlogo.png" alt="R 标志" caption="R 标志" >}}

#### 智商与身体特征

- 加载 iqsize 数据。
- 显示数据的散点图矩阵。
- 拟合多元线性回归模型，响应变量为 PIQ，预测变量为 Brain, Height 和 Weight。
- 显示模型结果。
- 使用 `anova` 函数以显示含顺序（I 型）平方和的 ANOVA 表。
- 使用 `Anova` 函数（来自 `car` 包）以显示含调整（III 型）平方和的 ANOVA 表。

```r
iqsize <- read.table("Data_files/iqsize.txt", header=T) #change to your file path
attach(iqsize)

pairs(cbind(PIQ, Brain, Height, Weight))

model <- lm(PIQ ~ Brain + Height + Weight)
summary(model)

anova(model) # Sequential (type I) SS

library(car)
Anova(model, type="III") # Adjusted (type III) SS
detach(iqsize)
```

#### 地下空气质量

- 加载 babybirds 数据。
- 显示数据的散点图矩阵。
- 使用 `scatter3d` 函数（来自 `car` 包）以创建数据的三维散点图。
- 拟合多元线性回归模型，响应变量为 Vent，预测变量为 O2 和 CO2。
- 显示模型结果。
- 使用 `Anova` 函数（来自 `car` 包）以显示含调整（III 型）平方和的 ANOVA 表。

```r
babybirds <- read.table("Data_files/babybirds.txt", header=T) #change to your file path
attach(babybirds)

pairs(cbind(Vent, O2, CO2))

# install.packages("car")

library(car)

scatter3d(Vent ~ O2 + CO2, revolutions=3, speed=0.5, grid=F)

model <- lm(Vent ~ O2 + CO2)
summary(model)

Anova(model, type="III") # Adjusted (type III) SS
detach(babybirds)
```

#### 肥皂泡沫示例（使用矩阵）

- 加载 soapsuds 数据。
- 拟合简单线性回归模型，响应变量为 suds，预测变量为 soap，并存储模型矩阵 X。
- 显示模型结果。
- 计算 $X^{T}X , X^{T}Y , (X^{T} X)^{-1}$  和 $b = (X^{T}X)^{-1} X^{T}Y$ .
- 拟合含线性相关预测变量的多元线性回归模型。

```r
soapsuds <- read.table("Data_files/soapsuds.txt", header=T) #change to your file path
attach(soapsuds)

model <- lm(suds ~ soap, x=T)
summary(model)

X <- model$x
t(X) %*% X

t(X) %*% suds

solve(t(X) %*% X)

solve(t(X) %*% X) %*% (t(X) %*% suds)

soap2 <- 2*soap
model <- lm(suds ~ soap + soap2)
summary(model)
detach(soapsuds)
```

#### 糕点甜度

- 加载 pastry 数据。
- 计算预测变量之间的相关系数并创建散点图。
- 拟合多元线性回归模型，响应变量为 Rating，预测变量为 Moisture 和 Sweetness，并显示模型结果。
- 创建数据散点图，用甜度标记各点，并用两条线表示各甜度水平的拟合回归方程。
- 拟合简单线性回归模型，响应变量为 Rating，预测变量为 Moisture，并显示模型结果。
- 拟合简单线性回归模型，响应变量为 Rating，预测变量为 Sweetness，并显示模型结果。

```r
pastry <- read.table("Data_files/pastry.txt", header=T) #change to your file path
attach(pastry)
cor(Sweetness, Moisture ) # 0
plot(Sweetness, Moisture)

model.12 <- lm(Rating ~ Moisture + Sweetness)
summary(model.12)

plot(Moisture, Rating, type="n")
for (i in 1:16) points(Moisture[i], Rating[i], pch=Sweetness[i], col=Sweetness[i])
for (i in c(2,4)) lines(Moisture[Sweetness==i], fitted(model.12)[Sweetness==i],
                        lty=i, col=i)
legend("topleft", legend=c("Sweetness = 4",
                           "Sweetness = 2"),
       col=c(4,2), pch=c(4,2), inset=0.02)

model.1 <- lm(Rating ~ Moisture)
summary(model.1)

model.2 <- lm(Rating ~ Sweetness)
summary(model.2)
```

#### 女性统计学学生

- 加载 statfemales 数据。
- 显示数据的散点图矩阵。
- 拟合多元线性回归模型，响应变量为 Height，预测变量为 momheight 和 dadheight，并显示模型结果。
- 创建残差图。

```r
statfemales <- read.table("Data_files/stat_females.txt", header=T)
attach(statfemales)

pairs(cbind(Height, momheight, dadheight))

model <- lm(Height ~ momheight + dadheight)
summary(model)

plot(fitted(model), residuals(model),
     panel.last = abline(h=0, lty=2))

detach(statfemales)
```

#### 医院感染

- 加载 infectionrisk 数据。
- 拟合多元线性回归模型，响应变量为 InfctRsk，预测变量为 Stay, Age 和 Xray，并显示模型结果。

```r
infectionrisk <- read.table("Data_files/infectionrisk.txt", header=T)
attach(infectionrisk)

model <- lm(InfctRsk ~ Stay + Age + Xray)
summary(model)
detach(infectionrisk)
```

#### 生理测量（使用矩阵）

- 加载 bodyfat 数据。
- 拟合多元线性回归模型，响应变量为 BodyFat，预测变量为 Triceps, Thigh 和 Midarm，并存储模型矩阵 X。
- 显示模型结果。
- 计算 MSE 和 $(X^{T} X)^{-1}$，并将二者相乘以求回归参数的方差协方差矩阵。
- 利用回归参数的方差协方差矩阵求出以下各项。
  - 回归参数的标准误。
  - 回归参数估计值之间的协方差和相关系数。

```r
bodyfat <- read.table("Data_files/bodyfat.txt", header=T)
attach(bodyfat)

model <- lm(Bodyfat ~ Triceps + Thigh + Midarm, x=T)
summary(model)

anova(model)

MSE <- sum(residuals(model)^2)/model$df.residual # 6.150306
X <- model$x
XTXinv <- solve(t(X) %*% X)

sqrt(MSE*diag(XTXinv)) # standard errors of the regression parameters

MSE*XTXinv[2,3] # cov(b1, b2) = -7.779145
XTXinv[2,3]/sqrt(XTXinv[2,2]*XTXinv[3,3]) # cor(b1, b2) = -0.9991072

detach(bodyfat)
```

#### 秘鲁人的血压

- 加载 peru 数据。
- 计算 FracLife 变量。
- 拟合完整多元线性回归模型，响应变量为 Systol，预测变量为九个预测变量。
- 拟合简化多元线性回归模型，响应变量为 Systol，预测变量为四个预测变量。
- 计算完整模型和简化模型的 SSE。
- 手工计算一般线性 F 统计量并求 p 值。
- 使用 `anova` 函数比较完整模型和简化模型，直接显示 F 统计量和 p 值。

```r
peru <- read.table("Data_files/peru.txt", header=T) #change to your file path
attach(peru)

FracLife <- Years/Age

model.1 <- lm(Systol ~ Age + Years + FracLife + Weight + Height + Chin +
              Forearm + Calf + Pulse)
summary(model.1)

anova(model.1)

model.2 <- lm(Systol ~ Age + Years + FracLife + Weight)
summary(model.2)

anova(model.2)

(2629.71-2172.58)/(34-29) / (2172.58/29) # F = 1.220371
pf(1.220371, 5, 29, lower.tail=F) # p-value = 0.3247213

anova(model.2, model.1)
detach(peru)
```

#### 大学生测量数据

- 加载 Physical 数据。
- 拟合完整多元线性回归模型，响应变量为 Height，预测变量为 LeftArm, LeftFoot, HeadCirc 和 nose。
- 创建残差图。
- 拟合简化多元线性回归模型，响应变量为 Height，预测变量为 LeftArm 和 LeftFoot。
- 计算完整模型和简化模型的 SSE。
- 手工计算一般线性 F 统计量并求 p 值。
- 使用 `anova` 函数比较完整模型和简化模型，直接显示 F 统计量和 p 值。
- 计算 (LeftArm | LeftFoot) 的偏 R 平方。

```r
physical <- read.table("Data_files/Physical.txt", header=T) #change to your file path
attach(physical)

model.1 <- lm(Height ~ LeftArm + LeftFoot + HeadCirc + nose)
summary(model.1)

plot(fitted(model.1), residuals(model.1),
     panel.last = abline(h=0, lty=2))

anova(model.1)

model.2 <- lm(Height ~ LeftArm + LeftFoot)
summary(model.2)

anova(model.2)

(240.18-238.35)/(52-50) / (238.35/50) # F = 0.1919446
pf(0.1919446, 2, 50, lower.tail=F) # p-value = 0.8259579

anova(model.2, model.1)

model.3 <- lm(Height ~ LeftFoot)
anova(model.3)
detach(physical)

(347.33-240.18) / 347.33 # Partial R-squared (LeftArm | LeftFoot) = 0.3084962
```
