## 概述

我们如何评价一个模型？我们如何知道所用的模型是否良好？考虑这些问题的一种方法是评估简单线性回归模型的基本假设在所讨论的数据集上是否合理。由于这些假设涉及（总体的）预测误差，我们通过研究（样本的）估计误差，即残差，来进行评估。

本课着重讨论图形残差分析。第 7 课在多元线性回归的背景下再次讨论这一主题时，我们还会研究用于评估假设的一些统计检验。在本课程的其余部分，特别是第 9 课，我们会讨论线性回归模型假设不成立时的各种补救方法。

### 学习目标

学完本课，你应该能够：

1. 理解为什么需要检查模型的假设。
2. 知道线性回归模型可能出现哪些问题。
3. 知道如何使用残差对拟合值图发现模型的各种问题。
4. 知道如何使用残差对预测变量图发现模型的各种问题。
5. 知道如何使用残差对顺序图发现某一类相互依赖的误差项。
6. 知道如何使用正态概率图发现非正态误差项。

## 4.1 背景

本课我们学习如何检查简单线性回归模型是否合适。回顾一下，构成简单线性回归模型的四个条件（“LINE”）是：

- [L]**线性函数**：在预测变量 $x_i,$ 的每个取值处，响应的均值 $\text{E}(Y_i),$ 是 $x_i.$ 的线性函数。
- [I]**独立**：误差 $\epsilon_{i},$ 相互独立。
- [N]**服从正态分布**：在预测变量 $x_i,$ 的每个取值处，误差 $\epsilon_{i},$ 服从正态分布。
- [E]**方差相等**：在预测变量 $x_i,$ 的每个取值处，误差 $\epsilon_{i},$ 具有相等的方差（记为 $\sigma^{2}$）。

对第一个条件（线性）的等价理解是，在预测变量 $x_i,$ 的每个取值处，误差的均值 $\text{E}(\epsilon_i),$ 为零。另一种描述全部四个假设的方式是，误差 $\epsilon_i,$ 是均值为零、方差恒定为 $\sigma^2.$ 的独立正态随机变量。

模型的四个条件基本上告诉我们模型可能出什么问题，即：

- 总体回归函数不是线性的。也就是说，响应 $Y_{i}$ 不是线性趋势（$\beta_{0} + \beta_{1} x_i$）加上一些误差 $\epsilon_i.$
- 误差项不独立。
- 误差项不服从正态分布。
- 误差项的方差不相等。

本课我们学习发现上述四种情况的方法，也学习如何识别以下两个问题：

- 模型适合除一个或少数几个异常观测值之外的所有观测值。也就是说，有没有“离群值”？
- 模型遗漏了一个重要的预测变量。也就是说，我们能否在模型中增加第二个或第三个预测变量，改用多元回归模型回答研究问题？

在开始之前，先弄清楚为什么必须评估我们建立并随后估计的任何回归模型。简而言之，这是因为：

- 回归分析中的所有估计、区间和假设检验都是在假定模型正确的基础上建立的。也就是说，所有公式都依赖于模型正确！
- 如果模型不正确，那么我们使用的公式和方法也可能不正确。

好消息是，有些模型条件比其他条件更宽容。因此，我们确实需要学会什么时候最该担心，什么时候可以对模型条件的违反更宽心一些。下面很好地概括了这种情况：

- 所有检验和区间对独立性的轻微偏离都非常敏感。
- 所有检验和区间对等方差条件的中等程度偏离都很敏感。
- $\beta_{0}$ 和 $\beta_{1}$ 的假设检验和置信区间对正态性的偏离相当“稳健”（即宽容）。
- 预测区间对正态性的偏离相当敏感。

重要的是记住，后果的严重程度总是与违反条件的程度有关。而且，你应该多么担心模型条件遭到违反，取决于你打算如何使用回归模型。例如，如果你只想用模型检验 *x* 与 *y* 之间是否存在关系，即检验斜率 $\beta_{1}$ 是否为 0，那么即使正态性条件似乎不成立，应该也没问题。另一方面，如果你想用模型预测未来的响应 $y_{\text{new}},$ 那么当误差项不服从正态分布时，你很可能得到不准确的结果。

简而言之，你需要学会恰如其分地担心。该担心时就担心，不该担心时就不要担心！而当你担心时，也有补救方法，我们会在本课程后面进一步学习。例如，可以尝试变换响应变量、预测变量或两者。本课后面有一个例子，第 9 课还会看到更多例子。

这一课尤其会让你接触到这样一种观念，数据分析是建立在科学（客观工具！）基础上的艺术（主观判断！）。因此，我们或许可以把数据分析叫作“艺术性的科学”！让我们开始吧！

### 残差分析的基本思想

回想一下，样本中并非所有数据点都会恰好落在最小二乘回归线上。任一数据点 $y_i$ 与其估计值 $\hat{y}_i$ 之间的垂直距离就是它的观测“残差”：

$$e_i = y_i-\hat{y}_i$$

每个观测残差都可以看作对实际未知的“真实误差”项的估计：

$$\epsilon_i = Y_i-E(Y_i)$$

让我们看图了解残差 $e_{i}$ 和未知真实误差项 $\epsilon_{i}.$ 之间的区别。图中的实线描述总体中真实的（未知的）线性关系。通常我们无法知道这条线。不过，如果知道，真实误差就是数据点到实线的距离。

另一方面，图中的虚线表示随机样本的估计线性关系。残差误差是数据点到虚线的距离。点击加号图标放大，查看这两种误差。

[图 4.1 交互式残差误差](https://h5p.org/h5p/embed/435089)

观测残差应当反映对未知真实误差项所假定的性质。因此，残差分析的基本思想是研究观测残差，看它们是否表现“得当”。也就是说，我们分析残差，看它们是否支持线性、独立性、正态性和等方差假设。

## 4.2 残差对拟合值图

进行残差分析时，最常绘制的是“残差对拟合值图”。它是一幅散点图，纵轴为残差，横轴为拟合值（估计响应）。这幅图用于发现非线性、误差方差不相等以及离群值。

让我们看一个例子，了解一幅“表现良好”的残差图是什么样的。一些研究者（Urbano-Marquez 等，1989）想确定饮酒量与肌肉力量是否呈线性关系。研究者在随机抽取的 *n* = 50 名酗酒男性样本中测量了终生饮酒总量（*x*）。他们还测量了每个人非惯用臂三角肌的力量（*y*）。所得数据（[Alcohol Arm 数据](https://online.stat.psu.edu/stat501/Data_files/alcoholarm.txt)）的拟合直线图如下。

{{< reader-figure src="stat501-l04-fig-alcoholarm-1.png" alt="肌肉力量对饮酒量及估计回归线" caption="图 4.2 肌肉力量对饮酒量及估计回归线" >}}

图中显示饮酒量与手臂力量之间可能存在递减的线性关系。它还表明数据集中没有异常数据点。此外，估计回归线周围的变异始终一致，说明误差方差相等的假设是合理的。

下面是该数据集的简单线性回归模型所对应的残差对拟合值图，模型以手臂力量为响应，以饮酒水平为预测变量。

{{< reader-figure src="stat501-l04-fig-alcoholarmvsfits-1.png" alt="Alcohol Arm 数据的残差对拟合值图" caption="图 4.3 Alcohol Arm 数据的残差对拟合值图" >}}

注意，按照定义，残差位于纵轴，拟合值位于横轴。你应该能够回看数据散点图，了解其中的数据点如何对应这里残差对拟合值图中的数据点。如果你对此有困难，请看原始散点图中以红色显示的五个数据点。注意，这些男性的饮酒量在 40 左右，他们的预测响应（拟合值）约为 14。还要注意这五个数据点偏离估计回归线的模式。

现在看看这五个数据点在残差对拟合值图中出现的位置和方式。它们的拟合值约为 14，偏离残差 = 0 直线的模式与偏离估计回归线的模式相同。你看出其中的联系了吗？任何恰好落在估计回归线上的数据点，其残差都是 0。因此，残差 = 0 直线对应于估计回归线。

这幅图是一幅表现良好的残差对拟合值图的典型例子。以下是这种图的特征，以及它们对简单线性回归模型适用性的提示。

- 残差在残差 = 0 直线周围“随机跳动”。这表明关系为线性的假设是合理的。
- 残差大致在残差 = 0 直线周围形成一条“水平带”。这表明误差项的方差相等。
- 没有一个残差从残差的基本随机模式中“突出”。这表明没有离群值。

一般来说，你希望残差对拟合值图看起来与上图相似。不过，别忘了，对这些图的解释是主观的。根据我的经验，初学残差分析的学生往往会过度解读这些图，把每一个起伏都看成潜在的问题。对于基于小数据集的残差对拟合值图，尤其要小心，别赋予它们过大的权重。有时数据集实在太小，解释残差对拟合值图也就没有多少意义了。别担心！经过练习，你会学会如何“读懂”这些图，不过你也会发现，解释这样的残差图并不简单。人类喜欢在混乱中寻找秩序，在随机性中寻找模式。这就像仰望天空中的云朵，迟早会看出动物的形状。在进行图形残差分析时，要抵制这种倾向。除非某种模式相当明显，否则尽量不要太激动，尤其是当你认为看到的“模式”仅基于少数几个观测值时。第 7 课会学习一些用于补充图形分析的数值方法。现在，尽力而为就好，如果不确定是否看到了某种模式，就直说不确定。


### 试一试！

#### 残差分析

用最小二乘法对 [Residual 数据集](https://online.stat.psu.edu/stat501/Data_files/residuals.txt) 中的数据点拟合直线，得到的估计为 $b_{0}$ = 6 和 $b_{1}$ = 3。（当然，你可以核实这一说法。）

{{< reader-exercise source="STAT 501 Lesson 4, Residual analysis" >}}
1. 将 *x* 值复制到 Minitab 工作表的某一列，例如 C1，将 *y* 值复制到 C2。
2. 使用最小二乘估计，为每个 $x_{i}$ 创建一个包含预测值 $\hat{y}_i$ 的新列——你可以用 Minitab 的计算器来完成。选择 Calc > Calculator… 在“Store result in variable”框中指定希望存放预测值的新列，例如 C3。在 Expression 框中输入 `6+3*C1`。选择 OK。预测值 $\hat{y}_i$ 应出现在 C3 列中。你可以将这一列命名为“fitted”。你还可以手算其中一项，确认确实算出了预测值。
3. 现在创建一个包含残差值的新列，例如 C4——再次使用 Minitab 的计算器。选择 Calc > Calculator… 在“Store result in variable”框中指定希望存放残差的新列，例如 C4。在 Expression 框中输入 `C2-C3`。残差 $e_{i}$ 应出现在 C4 列中。你可以将这一列命名为“resid.”。你还可以手算其中一项，确认确实算出了残差。
4. 创建一幅“残差对拟合值”图，即纵轴为残差（$e_{i}$）、横轴为拟合值（$\hat{y}_i$）的散点图。（参见 [Minitab 帮助——创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)。）残差围绕哪条水平线“随机跳动”（残差 = 多少？）？这条水平线代表什么？

<!-- solution -->

下面是包含拟合值和残差的数据。

| x | y | fitted | resid |
| --- | --- | --- | --- |
| 1 | 10 | 9 | 1 |
| 2 | 13 | 12 | 1 |
| 3 | 7 | 15 | -8 |
| 4 | 22 | 18 | 4 |
| 5 | 28 | 21 | 7 |
| 6 | 19 | 24 | -5 |

下面是这些残差对拟合值的散点图：

{{< reader-figure src="stat501-l04-4.2_sol_output_01.png" alt="残差对拟合值散点图" caption="图 4.4 残差对拟合值散点图" >}}

考虑到样本很小，残差似乎在残差 = 0 直线周围随机跳动。水平线 resid = 0（红色虚线）表示残差可能等于零的观测值，这意味着这些观测值会恰好落在拟合回归线上。
{{< /reader-exercise >}}

## 4.3 残差对预测变量图

残差对拟合值图的另一种选择是“残差对预测变量图”。它是一幅散点图，纵轴为残差，横轴为预测变量（*x*）的值。对于简单线性回归模型，如果横轴上的预测变量就是回归模型中使用的预测变量，那么残差对预测变量图不会提供残差对拟合值图之外的新信息。另一方面，如果横轴上的预测变量是一个新的、不同的预测变量，残差对预测变量图可以帮助确定是否应将该变量加入模型（从而改用多元回归模型）。

“残差对预测变量图”的解释与“残差对拟合值图”完全相同。也就是说，表现良好的图会随机跳动，并在残差 = 0 直线周围形成大致水平的带状区域。而且，没有数据点会从其他残差的基本随机模式中突出。

下面是该数据集简单线性回归模型的残差对预测变量图，模型以手臂力量为响应，以饮酒水平为预测变量。

{{< reader-figure src="stat501-l04-fig-alcoholarmresidualvsalc-1.png" alt="Alcohol Arm 数据的残差对预测变量图" caption="图 4.5 残差对饮酒量图" >}}

注意，按照定义，残差位于纵轴，预测变量的值——这些男性的终生饮酒量——位于横轴。现在你应该能够回看数据散点[图 4.2](https://online.stat.psu.edu/stat501/Lesson04.html#fig-alcoholarm) 和[图 4.3](https://online.stat.psu.edu/stat501/Lesson04.html#fig-alcoholarmvsfits)，了解其中的数据点如何对应[图 4.5](https://online.stat.psu.edu/stat501/Lesson04.html#fig-alcoholarmresidualvsalc) 中的数据点。

五个红色数据点应该再次有所帮助。这五名男性的饮酒量约为 40，因此这些点现在出现在图的“右侧”。实质上，在这个例子中，残差对预测变量图只是残差对拟合值图的镜像。残差对预测变量图没有提供新信息。

**例 4.1（血压）**

让我们看一个使用残差对预测变量图来确定是否应将另一个预测变量加入模型的例子。一位研究者想确定年龄、体重和患高血压的持续时间中，哪些是高血压患者舒张压的良好预测变量。研究者在 *n* = 20 名高血压患者的样本中测量了年龄（年）、体重（磅）、患高血压的持续时间（年）和舒张压（mm Hg）（[Blood Pressure 数据](https://online.stat.psu.edu/stat501/Data_files/bloodpress.txt)）。

以舒张压（BP）为响应、年龄为预测变量的回归：

{{< reader-figure src="stat501-l04-fig-bpageregress-1.png" alt="血压对年龄及估计回归线" caption="图 4.6 血压对年龄的回归图" >}}

表明舒张压与年龄之间存在中等强度的线性关系（$R^2 = 43.44\%$）。以舒张压（BP）为响应、体重为预测变量的回归：

{{< reader-figure src="stat501-l04-fig-bpwtregress-1.png" alt="血压对体重及估计回归线" caption="图 4.7 血压对体重的回归图" >}}

表明舒张压与体重之间存在很强的线性关系（$R^2 = 90.26\%$）。而以舒张压为响应、患病持续时间为预测变量的回归：

{{< reader-figure src="stat501-l04-fig-bpdurregress-1.png" alt="血压对患病持续时间及估计回归线" caption="图 4.8 血压对患病持续时间的回归图" >}}

表明舒张压与患高血压的持续时间之间几乎没有线性关联$(R^2= 8.6\%)$。总之，看来体重与舒张压的关联最强，年龄次之，持续时间最弱。

让我们研究各种残差对预测变量图，了解是否建议向上述三个简单线性回归模型中的任何一个添加预测变量。将血压对年龄回归，得到残差，再将残差对预测变量体重作图，得到下面的“残差对体重”图：

{{< reader-figure src="stat501-l04-fig-bpwtresiduals-1.png" alt="残差对体重图" caption="图 4.9 残差对体重图" >}}

这幅“残差对体重”图可以用于确定是否应将预测变量体重加入已经包含预测变量年龄的模型。一般来说，如果图中存在某种非随机模式，就表明值得将该预测变量加入模型。实质上，可以把纵轴上的残差看作“新响应”，即经过年龄调整的个人舒张压。如果“新响应”对某个预测变量的图显示非随机模式，就表明该预测变量能够解释新（调整后）响应的部分剩余变异。这里图中存在一种模式。看来，在已经包含年龄的模型中加入预测变量体重，将有助于解释响应的部分剩余变异。

我们还没有学习多元线性回归模型，即具有一个以上预测变量的回归模型。不过，你很快就会学到，它是简单线性回归的直接扩展。假设我们拟合以血压为响应、年龄和体重为两个预测变量的模型。我们还应将预测变量持续时间加入模型吗？让我们研究一下！将血压对体重和年龄回归，得到残差，再将残差对预测变量持续时间作图，得到下面的“残差对持续时间”图：

{{< reader-figure src="stat501-l04-fig-bpdurresiduals-1.png" alt="残差对持续时间图" caption="图 4.10 残差对持续时间图" >}}

图中的点没有显示模式或趋势，表明残差与持续时间之间没有关系。也就是说，残差对持续时间图告诉我们，没有必要将持续时间加入已经包含年龄和体重的模型。通过考虑个人的年龄和体重来解释其血压的变异后，个人的患病持续时间无法解释剩余变异中显著的一部分。


### 试一试！残差分析

#### 基本思想（续）

{{< reader-exercise source="STAT 501 · 4.3 Try It!" >}}
在上一节的练习中，你用“手工”方法为 [Residuals 数据集](https://online.stat.psu.edu/stat501/Data_files/residuals.txt) 创建了残差对拟合值图。现在，创建一幅残差对预测变量图，即纵轴为残差 $(e_i)$、横轴为预测变量值 $(x_i)$ 的散点图。（参见 Minitab 帮助中的[创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)。）这幅图与之前得到的残差对拟合值图有何不同（如果有的话）？

<!-- solution -->

两幅图唯一的区别是横轴的尺度。
{{< /reader-exercise >}}

#### 用残差图帮助识别其他合适的预测变量

为了评估正常个体的身体状况，了解他们能够消耗多少能量是有用的。由于消耗能量的过程需要氧气，一种评估方法是观察他们在体力活动达到峰值时的耗氧速率。为了考察峰值体力活动，研究者设计了让个体在跑步机上跑步的测试。在规定的时间间隔内，跑步机的速度和坡度都会增加。这样逐步让个体跑到其最大体力容量。最大容量由个体自己决定，无法继续时便停止。一位研究者让 44 名健康个体参加这样的跑步机测试，收集了以下数据：

{{< reader-block "Note" "译者注" >}}
官方正文称研究者让 44 名健康个体参加跑步机测试，但随文官方数据文件 treadmill.txt 只有 43 条完整记录。本课中由该数据复算的 R² 与多元回归结果均与 43 条记录相符；本稿保留原文“44 名”，不静默改成 43。若作者能补回缺的一条，应注明来源与版本后再重算。
{{< /reader-block >}}

- $vo_{2}$（*max*）= 耗氧量的一种度量，定义为每分钟每千克体重使用的氧气体积
- *dur* = 个体在跑步机上坚持的时间，单位为秒
- *age* = 个体的年龄，单位为年

[Treadmill Dataset](https://online.stat.psu.edu/stat501/Data_files/treadmill.txt) 包含这 44 名个体的数据。

{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 1" >}}
1. 使用 Minitab 的拟合直线图拟合简单线性回归模型，以 $vo_2$ 为响应 y，dur 为预测变量 x。（参见 Minitab 帮助——[创建拟合直线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。）是否似乎存在与 dur 的线性关系？
<!-- solution -->

是的，根据散点图和 $R^2$ = 81.9%，$vo_2$ 与 dur 之间似乎存在很强的线性关系。

{{< /reader-exercise >}}
{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 2" >}}
2. 现在，使用 Minitab 的拟合直线图，以 $vo_2$ 为响应 y、age 为预测变量 x 拟合简单线性回归模型。$vo_2$ 与 age 之间是否似乎存在线性关系？
<!-- solution -->

是的，根据散点图和 $R^2$ = 44.3%，$vo_2$ 与 age 之间似乎存在中等强度的线性关系。

{{< /reader-exercise >}}
{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 3" >}}
3. 使用 Minitab 的拟合直线图，以 dur 为响应 y、age 为预测变量 x 拟合简单线性回归模型。是否似乎存在 age 与 dur 的线性关系？
<!-- solution -->

是的，根据散点图和 $R^2$ = 43.6%，age 与 dur 之间似乎存在中等强度的线性关系。

{{< /reader-exercise >}}
{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 4" >}}
4. 现在使用 Minitab 的回归命令拟合简单线性回归模型，以 $vo_2$ 为响应 y，dur 为预测变量 x。同时要求绘制残差对 age 图。（参见 Minitab 帮助——[创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)。）残差对 age 图是否表明 age 是值得加入模型的另一个良好预测变量，能帮助解释 $vo_2$ 的部分变异？
<!-- solution -->

以 $vo_2$ 为响应 y、dur 为预测变量 x 拟合简单线性回归模型后，残差对 age 图没有表明 age 是值得加入模型的另一个良好预测变量，能帮助解释 $vo_2$ 的部分变异，因为图中似乎没有很强的线性趋势。

{{< /reader-exercise >}}
{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 5" >}}
5. 现在使用 Minitab 的回归命令拟合简单线性回归模型，以 $vo_2$ 为响应 y，age 为预测变量 x。同时要求绘制残差对 dur 图。残差对 dur 图是否表明 dur 是值得加入模型的另一个良好预测变量，能帮助解释 $vo_2$ 的部分变异？
<!-- solution -->

以 $vo_2$ 为响应 y、age 为预测变量 x 拟合简单线性回归模型后，残差对 dur 图表明 dur 可以是值得加入模型的另一个良好预测变量，能帮助解释 $vo_2$ 的部分变异，因为图中有中等强度的线性趋势。

{{< /reader-exercise >}}
{{< reader-exercise source="STAT 501 Lesson 4, Residual Analysis, 6" >}}
6. 总结这里发生的情况。
<!-- solution -->

两个预测变量中，dur 与 $vo_2$ 的线性关联比 age 更强。因此，在包含 dur 的模型中加入 age 没有益处。不过，在包含 age 的模型中加入 dur 有一定益处。如果这样做，并拟合同时以 age 和 dur 为预测变量的多元线性回归模型，就会发现 dur 显著（在 0.05 水平），而 age 不显著。总之，“最佳”模型只包含 dur，但包含 age 和 dur 的模型优于只包含 age 的模型。
{{< /reader-exercise >}}

## 4.4 使用残差图识别具体问题

本节我们学习如何使用残差对拟合值（或预测变量）图来发现所建立的回归模型中的问题。具体而言，我们考察以下问题：

- 非线性回归函数如何在残差对拟合值图上表现出来
- 不相等的误差方差如何在残差对拟合值图上表现出来
- 离群值如何在残差对拟合值图上表现出来

**注意！** 虽然这里的讨论使用残差对拟合值图，我们也同样可以使用残差对预测变量图（前提是该预测变量就在模型中）。

**非线性回归函数如何在残差对拟合值图上表现出来？**

回答：

残差以某种系统性的方式偏离 0，例如在较小的 *x* 值处为正，在中等 *x* 值处为负，在较大的 *x* 值处又为正。任何系统性的（非随机的）模式都足以表明回归函数不是线性的。

**例**

轮胎胎面磨损与行驶里程呈线性关系吗？位于俄亥俄州阿克伦的 Smith Scientific Services 实验室进行了一项实验，以回答这个研究问题。研究者由此获得了一个数据集（[Treadwear 数据](https://online.stat.psu.edu/stat501/Data_files/treadwear.txt)），其中包含行驶里程（*x*，单位为千英里）和剩余沟槽深度（*y*，单位为密耳）。所得数据的拟合直线图：

{{< reader-figure src="stat501-l04-fig-mileaagegrooveregress-1.png" alt="沟槽深度与里程回归图" caption="图 4.11 沟槽深度与里程回归图" >}}

表明沟槽深度与里程之间存在关系。只是这种关系并非线性。与通常情况一样，相应的残差对拟合值图更突显了这一点：

{{< reader-figure src="stat501-l04-fig-grooveresidfits-1.png" alt="残差对拟合值图" caption="图 4.12 残差对拟合值图" >}}

注意！残差以系统性的方式偏离 0。在较小的 *x* 值处为正，在中等 *x* 值处为负，在较大的 *x* 值处又为正。显然，非线性模型能更好地描述两个变量之间的关系。

顺便问一下，你注意到 $r^2$ 值很高（95.26%）了吗？这是对以下警告的一个极好例证：“不应把较大的 $r^2$ 值理解为估计回归线很好地拟合了数据。”较大的 $r^2$ 值告诉你，如果想预测沟槽深度，考虑里程比不考虑更好。不过，残差对拟合值图告诉你，建立非线性模型会比建立线性模型得到更好的预测。

**不相等的误差方差如何在残差对拟合值图上表现出来？**

回答：

误差方差不恒定会在残差对拟合值（或预测变量）图上呈现以下任一特征：

- 图形呈“扇形展开”。也就是说，*x* 较小时，残差接近 0，*x* 较大时，残差更为分散。
- 图形呈“漏斗形收拢”。也就是说，*x* 较小时，残差较为分散，*x* 较大时，残差接近 0。
- 或者，残差对拟合值图中残差的离散程度以某种复杂的方式变化。

**一个例子**

钚的活度与阿尔法粒子计数有何关系？钚发射称为阿尔法粒子的亚原子粒子。用于检测钚的设备以每秒计数记录阿尔法粒子撞击的强度。为了研究钚活度（*x*，单位为 pCi/g）与阿尔法计数率（*y*，单位为次/秒）之间的关系，研究者对 23 个钚样本进行了研究。所得数据（[Alpha Pluto 数据](https://online.stat.psu.edu/stat501/Data_files/alphapluto.txt)）的拟合直线图如下：

{{< reader-figure src="stat501-l04-fig-plutoalpharegress-1.png" alt="钚活度与阿尔法计数回归图" caption="图 4.13 钚与阿尔法压力的回归图" >}}

{{< reader-block "Note" "译者注" >}}
原图注写作 Alpha Pressure，图中变量和正文所指为阿尔法粒子计数率。
{{< /reader-block >}}

图中显示阿尔法计数率与钚活度之间可能存在线性关系。它还表明误差项围绕回归线的变异并不恒定——随着钚水平增加，阿尔法计数率的均值增加，方差也增加。也就是说，拟合直线图表明等方差假设遭到违反。与通常情况一样，相应的残差对拟合值图更突显了这一点：

{{< reader-figure src="stat501-l04-fig-vsfitsalpha-1.png" alt="残差对拟合值图" caption="图 4.14 残差对拟合值图" >}}

注意！残差从左到右“呈扇形展开”，围绕残差 = 0 直线的散布并不一致。残差对拟合值图表明误差方差不相等。

**离群值如何在残差对拟合值图上表现出来？**

回答：

该观测值的残差与其他残差的基本随机模式分离。如果一个离群值确实严重偏离其余数据的模式，残差图的随机模式甚至可能消失。

**一个例子**

烟草消费与酒精消费之间有关系吗？英国政府定期调查家庭支出。其中一项调查（Family Expenditure Survey，Department of Employment，1981）确定了英国 *n* = 11 个不同地区的家庭每周烟草平均支出（*x*，单位为英镑）和酒精饮料平均支出（*y*，单位为英镑）。所得数据（[Alcohol Tobacco 数据](https://online.stat.psu.edu/stat501/Data_files/alcoholtobacco.txt)）的拟合直线图：

{{< reader-figure src="stat501-l04-fig-tobaccoalcregress-1.png" alt="烟草与酒精饮料支出回归图" caption="图 4.15 烟草与酒精饮料支出回归图" >}}

表明图的右下角有一个离群值——它对应北爱尔兰地区。实际上，这个离群值与其余数据的模式相距如此之远，以至于它似乎在朝自己的方向“拉动直线”。与通常情况一样，相应的残差对拟合值图更突显了这一点：

{{< reader-figure src="stat501-l04-fig-vsfitstobaccoalc-1.png" alt="残差对拟合值图" caption="图 4.16 残差对拟合值图" >}}

注意，北爱尔兰的残差与其他残差的基本随机模式分离。也就是说，残差对拟合值图表明存在离群值。

顺便说一下，这是对以下警告的一个极好例证：“决定系数 $r^2$ 可以受到仅仅一个数据点的极大影响。”注意，上面包含全部 *n* = 11 个地区的数据集的 $r^2$ 值为 5%。从数据集中删除北爱尔兰的数据点并重新拟合回归线，我们得到：

{{< reader-figure src="stat501-l04-fig-tobalcregressnooutlier-1.png" alt="删除离群值后的回归图" caption="图 4.17 删除离群值后的回归图" >}}

$r^2$ 值从 5%（“无关系”）跃升至 61.5%（“中等关系”）！一个数据点能极大地影响 $r^2$ 值吗？显然能！

现在，你可能想知道残差必须有多大，才应将数据点标记为离群值。答案并不简单，因为残差的大小取决于响应变量的单位。也就是说，如果测量单位是磅，残差的单位就是磅。如果测量单位是英寸，残差的单位就是英寸。因此，我们无法定义一条标记异常大残差的统一“经验法则”。

这个问题有一种解决办法。我们可以用残差除以其标准差，使残差“无量纲”。这样就得到了所谓的“标准化残差”。它们告诉我们，一个数据点在估计回归线上方（若为正）或下方（若为负）相距多少个标准差。

（注意！标准化残差有多种不同方法，我们将在第 11 课讨论。）回顾经验法则，对于服从正态分布的数据，95% 的测量值落在均值上下两个标准差以内。因此，标准化残差大于 2 或小于 -2 的观测值都可能被标记以作进一步调查。重要的是要注意，采用这种“大于 2、小于 -2 的规则”，即使数据完全正常，数据集中也约有 5% 的测量值会被标记。最好不要把这条经验法则当作一成不变、深信不疑的硬性规则！因此，在大多数情况下，进一步调查标准化残差大于 3 或小于 -3 的观测值可能更实际。（根据经验法则，我们预期只有 0.3% 的观测值属于这一类。）

支出调查例子所对应的标准化残差对拟合值图如下：

{{< reader-figure src="stat501-l04-fig-vsfittobaccostdresid-1.png" alt="标准化残差对拟合值图" caption="图 4.18 标准化残差对拟合值图" >}}

可疑数据点的标准化残差小于 -2。也就是说，该数据点位于其均值下方两个以上标准差处。由于这个数据集很小，应标记该数据点以作进一步调查！

顺便说一下，大多数统计软件都会识别标准化残差较大的观测值。下面是支出调查例子中 R 的部分输出：

```text
   Index Fitted.Value  Residual Standardized.Resid Hat.Value
11    11     5.728007 -1.708007          -2.575075 0.3451163
   Unusually.Large.Residual
11                      Yes
```

Minitab 用“R”标记标准化残差较大的观测值。在我们的例子中，Minitab 报告观测值 #11（烟草 = 4.56，酒精饮料 = 4.02）的标准化残差较大（-2.58）。这个数据点已被标记以作进一步调查。

注意！我有意使用“标记以作进一步调查”这个短语。我没有说应该“删除”数据点。以下是我在发现一个异常数据点后建议采用的策略：


1. 确定记录或输入该数据点时是否犯了简单且可纠正的错误。例如抄录错误（把 26.1 记成 62.1）或数据输入错误（把 9.1 输入为 99.1）。纠正发现的错误。
2. 确定测量方式是否使得继续将该实验单位纳入研究已无法得到合理解释。是否有某个程序未按研究指南执行？例如，是否在站立而非坐着时测量了某人的血压？是否测量了不属于目标总体的人？例如，是否由男性而非女性完成了调查？如果有充分理由，就从数据集中删除该数据点。
3. 如果前两步未能解决问题，考虑分析数据两次，一次包含该数据点，一次排除该数据点。报告两次分析的结果。

## 4.5 残差对顺序图

回顾一下，线性回归模型的第二个条件——“I”条件——要求误差项相互独立。本节学习如何利用“残差对顺序图”检测误差项不独立的一种特定形式，即序列相关。如果数据是按时间（或空间）顺序取得的，残差对顺序图有助于观察序列中彼此接近的误差项是否相关。

只有知道数据收集的顺序，这种图才适用！把这句话标亮、画下划线、圈起来，……呃，转念一想，如果你在电脑屏幕上读这段话，就别这么做了。不过，想尽办法记住它——这是刚接触回归分析的人很容易犯的错误。

那么，残差对顺序图究竟是什么呢？顾名思义，它是一张散点图，纵轴为残差，横轴为数据收集的顺序。下面是一张表现良好的残差对顺序图：

{{< reader-figure src="stat501-l04-fig-behavedresidvsorder-1.png" alt="残差对顺序图的良好示例" caption="图 4.19：良好的残差对顺序图" >}}

正如我们所希望的，残差在残差 = 0 这条线附近随机波动。一般来说，残差在残差 = 0 线附近呈现正常的随机噪声，表明不存在序列相关。

让我们看看可能得到的几类残差对顺序图，了解它们各自说明什么。

### 时间趋势

如下图所示，残差对顺序图呈现（正向）趋势：

{{< reader-figure src="stat501-l04-fig-positivetrendresidvsorder-1.png" alt="呈正趋势的残差对顺序图" caption="图 4.20：正趋势残差对顺序图" >}}

这表明响应的部分变异由时间引起。因此，在模型中加入“时间”这一预测变量或许是个好主意。也就是说，你像解读其他残差对预测变量图一样解读这张图，只不过这里的预测变量是“时间”。

### 正序列相关

一张如下所示的残差对顺序图：

{{< reader-figure src="stat501-l04-fig-positiveserialresidvsorder-1.png" alt="呈正序列相关的残差对顺序图" caption="图 4.21：正序列相关残差对顺序图" >}}

表明误差项之间存在“正序列相关”。也就是说，若在时间上紧随残差之后的残差往往与它同号且大小大致相同，就存在正序列相关。这张图表明误差项独立的假设遭到了违背。

下面是另一个不那么明显的具有正序列相关的数据集示例：

[图 4.22：交互式正序列相关](https://h5p.org/h5p/embed/435208)

你能看出周期性趋势吗——先上升再下降，上下波动，然后再次上升？如果看不出来，就把左侧的箭头拖过整张图。当然，这里的误差项正序列相关不像前例那样明显。这两个例子放在一起很好地说明了“后果的严重程度与违背假设的严重程度有关”。前例中的违背比本例严重得多。因此，我们应该预期，前例中使用回归模型的后果会比本例严重得多。无论哪种情况，都建议你离开回归分析的范畴，转向“时间序列建模”。

### 负序列相关

一张如下所示的残差对顺序图：

{{< reader-figure src="stat501-l04-fig-negativetrendresidvsorder-1.png" alt="呈负序列相关的残差对顺序图" caption="图 4.23：负序列相关残差对顺序图" >}}

表明误差项之间存在“负序列相关”。若某种符号的残差在时间上往往紧接着出现相反符号的残差，就存在负序列相关。什么？看不出来吗？如果从左到右依次连接各点，你应该就能看出规律。如果还看不出来，就把左侧的箭头拖过整幅图：

[图 4.24：交互式负序列相关](https://h5p.org/h5p/embed/435263)

负、正、负、正、负、正，依此类推。这张图表明误差项独立的假设遭到了违背。如果得到这样的残差对顺序图，同样建议你离开回归分析的范畴，转向“时间序列建模”。

## 4.6 残差的正态概率图

回顾一下，线性回归模型的第三个条件——“N”条件——要求误差项服从正态分布。本节学习如何利用“残差的正态概率图”判断假设误差项服从正态分布是否合理。

任何正态概率图背后的基本思想如下。如果数据服从均值为 $\mu$、方差为 $σ^{2}$ 的正态分布，那么以正态分布的理论百分位数与观测到的样本百分位数作图，所得关系应近似线性。由于我们关心误差项的正态性，就绘制残差的正态概率图。如果所得图近似线性，我们便继续假设误差项服从正态分布。

任何正态分布的理论第 *p* 百分位数是这样一个值，低于它的测量值占 *p*%。下面的屏幕录像演示理论第 *p* 百分位数。

[视频 4.1：理论第 p 百分位数](https://www.youtube.com/embed/8xITzj7LJxY)

问题在于，要确定正态分布的百分位数，就需要知道均值 $\mu$ 和方差 $\sigma^2.$ 当然，参数 $\mu$ 和 $σ^{2}$ 通常未知。统计理论告诉我们，可以直接假设 $\mu = 0$ 且 $\sigma^2 = 1.$ 这样，确定标准正态曲线的百分位数就很直接了。第 *p* 百分位数就化为一个“*Z* 分数”（或“正态分数”）。下面的屏幕录像演示第 *p* 百分位数如何化为正态分数。

[视频 4.2：第 p 百分位数如何化为正态分数](https://www.youtube.com/embed/MaHTfkpHhYg)

任何数据集的样本第 *p* 百分位数，大致来说，是低于该值的测量值占 *p*% 的那个值。例如，中位数只是第 50 百分位数的另一名称，它是使 50%（即一半）的测量值低于它的值。现在，如果让你确定第 27 百分位数，你就把数据排序，确定一个值，使数据集中 27% 的点低于它。以此类推。

考虑一个拟合含 9 个观测值的模拟数据集的简单线性回归模型，这样我们考虑的是第 10、20、……、90 百分位数。残差的正态概率图是一张以正态分布的理论百分位数为横轴、残差的样本百分位数为纵轴的散点图，例如：

{{< reader-figure src="stat501-l04-fig-qqplot-1.png" alt="正态概率图" caption="图 4.25：正态概率图" >}}

对角线（经过理论分布的下四分位数和上四分位数）为判断理论百分位数与样本百分位数之间的关系是否线性提供了视觉辅助。

注意，理论百分位数和样本百分位数之间的关系近似线性。因此，残差的正态概率图表明误差项确实服从正态分布。

统计软件有时提供正态性检验，以补充正态概率图的视觉判断（第 7 课将再次讨论正态性检验）。不同软件有时会交换这张图的坐标轴，但解读方法不变。

让我们看看可能得到的几类正态概率图，了解它们各自说明什么。

### 正态分布的残差

#### 直方图

下面的残差直方图表明残差（因而误差项）服从正态分布：

{{< reader-figure src="stat501-l04-hist1.jpeg" alt="服从正态分布的残差" caption="图 4.26：正态分布的残差" >}}

#### 正态概率图

下面的残差直方图表明残差（因而误差项）服从正态分布：

{{< reader-figure src="stat501-l04-qq1.jpeg" alt="近似线性的正态概率图" caption="图 4.27：近似线性的正态概率图" >}}

{{< reader-block "Note" "译者注" >}}
原文上句称“直方图”，本小节标题和图 4.27 所示均为正态概率图。
{{< /reader-block >}}

### 正态残差中有一个离群值

#### 直方图

下面的残差直方图表明残差（因而误差项）服从正态分布。不过，有一个极端离群值（大于 4）：

{{< reader-figure src="stat501-l04-hist2.jpeg" alt="含一个离群值的正态残差" caption="图 4.28：含一个离群值的正态残差" >}}

#### 正态概率图

这是相应的残差正态概率图：

{{< reader-figure src="stat501-l04-qq2.jpeg" alt="含一个离群值的近似线性正态概率图" caption="图 4.29：含一个离群值的正态概率图" >}}

这是残差服从正态分布但只有一个离群值时，正态概率图形态的典型例子。除一个数据点外，关系近似线性。从数据集中移除这个离群值后，我们可以继续假设误差项服从正态分布。

### 偏斜残差

#### 直方图

下面的残差直方图表明残差（因而误差项）不服从正态分布。相反，残差分布相当偏斜。

{{< reader-figure src="stat501-l04-hist3.jpeg" alt="非正态残差直方图，向右偏斜" caption="图 4.30：非正态残差直方图" >}}

#### 正态概率图

这是相应的残差正态概率图：

{{< reader-figure src="stat501-l04-qq3.jpeg" alt="偏斜残差的正态概率图，呈曲线模式" caption="图 4.31：偏斜残差的正态概率图" >}}

这是残差偏斜时正态概率图的典型例子。显然，误差项服从正态分布的条件未得到满足。

### 厚尾残差

#### 直方图

下面的残差直方图表明残差（因而误差项）不服从正态分布。极端的正残差和负残差都太多了。我们称这种分布为“厚尾分布”。

{{< reader-figure src="stat501-l04-hist4.jpeg" alt="具有较多极端正负残差的直方图" caption="图 4.32：厚尾残差直方图" >}}

#### 正态概率图

这是相应的残差正态概率图：

{{< reader-figure src="stat501-l04-qq4.jpeg" alt="厚尾残差的正态概率图，模式非线性" caption="图 4.33：厚尾残差的正态概率图" >}}

样本百分位数与理论百分位数之间的关系不是线性的。同样，误差项服从正态分布的条件未得到满足。

### 4.6.1 正态概率图与直方图

虽然残差直方图和正态概率图都能用于图形化检查近似正态性，但正态概率图通常更有效。直方图有助于识别高度不对称的分布，但除非样本量相对较大，否则它不太有助于专门识别正态分布（与其他对称分布区分）。一个问题是直方图对柱形分界点的选择很敏感，小小的变化有时就会显著改变视觉印象。相比之下，正态概率图更直接有效，判断点是否靠近对角线，通常比判断直方图的柱形是否足够接近正态钟形曲线更容易。

例如，考虑下面这个包含 20 个服从正态分布的数据点的样本直方图：

{{< reader-figure src="stat501-l04-fig-histogramofY-1.png" alt="Y 的直方图" caption="图 4.34：Y 的直方图" >}}

这个直方图没有呈现正态钟形曲线的外观，我们可以说它有一个以 2 为中心的全局最高柱，以及一个以 3 为中心的较小局部峰。它看起来几乎是双峰分布，我们可能会怀疑数据是否来自正态分布（记住，它实际上确实来自正态分布）。

相比之下，下面的正态概率图看起来很好，各点整齐地沿对角线排列：

{{< reader-figure src="stat501-l04-fig-norprobplotofY-1.png" alt="Y 的正态概率图" caption="图 4.35：Y 的正态概率图" >}}

顺便说一下，通过调整横轴上的分界点，可以为这些数据画出更像正态分布的直方图：

{{< reader-figure src="stat501-l04-fig-histogramofYb-1.png" alt="Y 的直方图" caption="图 4.36：Y 的直方图" >}}

数据与之前完全相同，但横轴上的分界点变了，图的视觉印象也完全变了。

总之，在视觉判断正态性方面，正态概率图通常比直方图更有效。

## 4.7 通过目视检查评估线性

简单线性回归模型的第一个条件涉及线性。在每个预测变量值处，响应的均值应当是预测变量的线性函数。简单线性回归的妙处在于——其中有一个响应 *y*，只有一个预测变量 *x*——我们只需看一张简单的散点图，就能对这一条件有很好的感受（因此在这种情况下甚至不必看残差图）。先来看三个不同的例子。

**例 4.2（皮肤癌与死亡率）** 数据是否表明线性函数足以描述皮肤癌死亡率与纬度之间的关系（[Skin Cancer 数据集](https://online.stat.psu.edu/stat501/Data_files/skincancer.txt)）？

{{< reader-figure src="stat501-l04-fig-skincancer1-1.png" alt="死亡率对纬度" caption="图 4.37：死亡率对纬度" >}}

答案是肯定的！纬度与皮肤癌死亡率之间的关系似乎确实是线性的，因此最好用线性函数概括数据中的趋势。

**例 4.3（短吻鳄）** 从航空照片或船上可以相当准确地估计短吻鳄的长度。然而，估计其体重要困难得多。一种办法是使用回归模型概括短吻鳄长度与体重之间的趋势。这样，就可以利用从航空照片或船上获得的长度预测体重。采用这一办法时，一些野生动物生物学家捕获了一个包含 *n = 25* 只短吻鳄的随机样本。他们测量了每只短吻鳄的长度（*x*，英寸）和体重（*y*，磅）。（[Alligator 数据集](https://online.stat.psu.edu/stat501/Data_files/alligator.txt)）

所得数据是否表明线性函数足以描述短吻鳄长度与体重之间的关系？

{{< reader-figure src="stat501-l04-fig-alligatorregress-1.png" alt="短吻鳄体重对长度及估计回归线" caption="图 4.38：短吻鳄体重对长度及估计回归线" >}}

答案是否定的！你不觉得曲线函数能更充分地描述这一趋势吗？散点图相当清楚地表明，在这种情况下线性模型不够充分。

**例 4.4（合金腐蚀）** 对 13 个（*n = 13*）由 90% 铜和 10% 镍组成的合金试样进行了腐蚀测试，每个试样具有特定的铁含量。每个试样在含盐海水中以每秒 30 英尺的速度旋转 60 天。腐蚀量以每天每平方分米损失的毫克数计量。研究人员希望研究铁含量（*x*）与腐蚀造成的重量损失（*y*）之间的关系。（[Corrosion 数据集](https://online.stat.psu.edu/stat501/Data_files/corrosion.txt)）

下图中的数据是否表明线性函数足以描述铁含量与腐蚀造成的重量损失之间的关系？

{{< reader-figure src="stat501-l04-fig-corrosionregress-1.png" alt="重量损失对铁含量及估计回归线" caption="图 4.39：重量损失对铁含量" >}}

答案是肯定的！与第一个例子一样，目视检查数据表明，线性模型足以描述铁含量与腐蚀造成的重量损失之间的趋势。

### 试一试！目视检查图形

1. **收入与第一个孩子出生的时间。** [Income and Birth 数据集](https://online.stat.psu.edu/stat501/Data_files/incomebirth.txt)包含 *n = 20* 对夫妻中丈夫的年收入（inc，美元），以及从结婚到第一个孩子出生的时间（time，月）。（从收入就能看出，这个数据集相当老了！）

{{< reader-exercise source="STAT501 Lesson 4, Try It 1" >}}

（a）以 time 为响应、inc 为预测变量，创建拟合线图。（参见 Minitab 帮助：[创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。）

（b）看这张图，线性函数是否足以描述 inc 与 time 之间的关系？请解释。

<!-- solution -->

不够，数据表明 *Y =* time 与 *X =* inc 之间存在曲线关系。

{{< reader-figure src="stat501-l04-4.7_plot_01.png" alt="收入与时间的拟合线图" caption="图 4.40：时间对收入" >}}

{{< /reader-exercise >}}

2. **蓝鳃太阳鱼。** [Blue Gills 数据集](https://online.stat.psu.edu/stat501/Data_files/bluegills.txt)包含 *n = 78* 条蓝鳃太阳鱼的长度（毫米）和年龄（年）。

{{< reader-exercise source="STAT501 Lesson 4, Try It 2" >}}

（a）以长度为响应、年龄为预测变量，创建拟合线图。

（b）看这张图，线性函数是否足以描述年龄与长度之间的关系？请解释。

<!-- solution -->

可能不够，因为在 1–4 岁时，增长趋势似乎比拟合直线更陡，而在 5–6 岁时，长度似乎趋于平稳。

{{< reader-figure src="stat501-l04-4.7_plot_02.png" alt="年龄与长度的拟合线图" caption="图 4.41：长度对年龄" >}}

{{< /reader-exercise >}}

3. **Gesell 适应性评分。** [Adaptive 数据集](https://online.stat.psu.edu/stat501/Data_files/adaptive.txt)包含 *n = 21* 名患发绀型心脏病的儿童的 Gesell 适应性评分和年龄（月）。

{{< reader-exercise source="STAT501 Lesson 4, Try It 3" >}}

（a）以 score 为响应、age 为预测变量，创建拟合线图。

（b）看这张图，线性函数是否足以描述年龄与评分之间的关系？请解释。

<!-- solution -->

线性函数对大部分数据点的关系描述得相当好，但似乎强烈受到最右侧 age = 42 的点的影响，而顶部 score = 120 的点似乎与整体趋势不太吻合。

{{< reader-figure src="stat501-l04-4.7_plot_03.png" alt="年龄与评分的拟合线图" caption="图 4.42：评分对年龄" >}}

{{< /reader-exercise >}}

## 4.8 更多示例

**例 4.5（良好的残差图）** 对 *n = 167* 名学生的数据使用直线模型后，下面是残差对拟合值图，其中 *y =* 手掌跨度（厘米），*x =* 身高（英寸）（[Hand and Height 数据集](https://online.stat.psu.edu/stat501/Data_files/handheight.txt)）。

{{< reader-figure src="stat501-l04-fig-handheightresiduals-1.png" alt="手掌跨度数据的残差对拟合值图" caption="图 4.43：手掌跨度数据的残差对拟合值图" >}}

*解读*：这张图看起来不错，因为整个范围内的方差大致相同，也没有令人担忧的模式。模型或数据似乎没有问题。

**例 4.6（使用错误模型产生的残差图）** 对 *y =* 化学溶液浓度、*x =* 溶液配制后的时间的数据使用直线模型后，下面是残差对拟合值图（[Solutions Concentration 数据集](https://online.stat.psu.edu/stat501/Data_files/solutions_conc.txt)）。

{{< reader-figure src="stat501-l04-fig-concentrationresiduals-1.png" alt="浓度数据的残差对拟合值图" caption="图 4.44：浓度数据的残差对拟合值图" >}}

*解读*：这张残差图显示出两个问题。首先，模式呈曲线，表明使用了错误类型的方程。其次，随着拟合值（预测值）增加，方差（垂直方向的散布）增大。

**例 4.7（方差恒定假设不成立的迹象）** 对 *y =* 房屋售价、*x =* 房屋面积（平方英尺）的数据使用直线模型后，下面是残差对拟合值图（[Real estate 数据集](https://online.stat.psu.edu/stat501/Data_files/realestate.txt)）。

{{< reader-figure src="stat501-l04-fig-salepriceresiduals-1.png" alt="房地产数据的残差对拟合值图" caption="图 4.45：房地产数据的残差对拟合值图" >}}

*解读*：这张残差对拟合值图表明，随着拟合值（售价的预测值）增加，残差方差（垂直方向的散布）增大。这违背了误差方差恒定的假设。

**例 4.8（误差正态分布假设成立的迹象）** 下图为使用直线模型拟合美国怀俄明州黄石国家公园老忠实间歇泉两次喷发之间的等待时间（*y =* next）与上次喷发持续时间（*x =* duration）后所得残差的直方图和正态概率图。（[Old Faithful 数据集](https://online.stat.psu.edu/stat501/Data_files/oldfaithful.txt)）

{{< reader-figure src="stat501-l04-fig-residualhistogram-1.png" alt="老忠实间歇泉数据的残差直方图" caption="图 4.46：老忠实间歇泉数据的正态概率图" >}}

{{< reader-block "Note" "译者注" >}}
原文图 4.46 和 4.47 的图注相同。图 4.46 实为直方图，图 4.47 为正态概率图。
{{< /reader-block >}}

{{< reader-figure src="stat501-l04-fig-residualhistogram-2.png" alt="老忠实间歇泉数据残差的正态概率图" caption="图 4.47：老忠实间歇泉数据的正态概率图" >}}

*解读*：直方图大致呈钟形，表明假设误差服从正态分布是合理的。正态概率图的模式呈直线，因此这张图也提供了假设误差服从正态分布是合理的证据。

**例 4.9（误差正态分布假设不成立的迹象）** 下面是直线回归残差的正态概率图，其中 *y =* 医院感染风险，*x =* 医院平均住院时间。观测单位是医院，数据取自第 1 和第 2 地区（[Infection Risk 数据集](https://online.stat.psu.edu/stat501/Data_files/infectionrisk.txt)）。

{{< reader-figure src="stat501-l04-fig-probplotinfctrisk-1.png" alt="感染风险数据残差的正态概率图" caption="图 4.48：感染风险数据的正态概率图" >}}

*解读*：图形与直线模式有一些偏离，表明分布的尾部比正态分布更厚。

**例 4.10（停车距离数据）** 我们研究变换 *y* 有时如何帮助解决方差不恒定的问题。我们将考察停车距离数据，其中 *y =* 汽车停车距离，*x =* 刹车时汽车的速度（[Car Stopping 数据集](https://online.stat.psu.edu/stat501/Data_files/carstopping.txt)）。下图展示了数据。

{{< reader-figure src="stat501-l04-fig-probplotstopdist-1.png" alt="停车距离对速度的散点图" caption="图 4.49：停车距离对速度散点图" >}}

{{< reader-block "Note" "译者注" >}}
原图的替代文字误指感染风险数据的正态概率图，此处按图中坐标轴说明。
{{< /reader-block >}}

对这些数据拟合简单线性回归模型会同时遇到曲率和方差不恒定的问题。一种可能的补救办法是变换 *y*。经过一些试验，我们发现 $\sqrt{y}$ 与 *x* 之间近似线性，且没有方差不恒定的迹象。

下面的 Minitab 输出给出了距离平方根对速度的回归方程，以及速度为每小时 10、20、30 和 40 英里时的预测值和预测区间。预测针对的是停车距离的平方根。

### 回归方程

sqrtdist = 0.918 + .253 Speed

| Speed | Fit | 95% PI |
| --- | --- | --- |
| 10 | 3.44 | 1.98, 4.90 |
| 20 | 5.97 | 4.52, 7.42 |
| 30 | 8.50 | 7.03, 9.97 |
| 40 | 11.03 | 9.53, 12.52 |

然后，下面的输出给出了将结果平方（即变换回原始数据尺度）后的预测值和预测区间。

| Speed | Fit | 95% PI |
| --- | --- | --- |
| 10 | 11.83 | 3.92, 24.01 |
| 20 | 35.64 | 20.43, 55.06 |
| 30 | 72.25 | 49.42, 99.40 |
| 40 | 121.66 | 90.82, 156.75 |

{{< reader-block "Note" "译者注" >}}
校订：源文第一张表在速度为 40 时的预测区间上限印作 13.53，平方约为 183.06，与第二张表 156.75 不符。本稿用官方 carstopping.txt（n = 63）对原模型 $\sqrt{StopDist} = \beta_0 + \beta_1 Speed$ 独立复算：拟合值约 11.021，95% 预测区间约 (9.520, 12.522)，平方得约 (90.63, 156.80)，与第二表 156.75 及第一表上限 12.52 相符（末位差异来自原软件显示/舍入精度）。本稿据此仅订正第一表该上限为 12.52；第二表原显示 156.75 与其余数值保留，修订依据见技术证据。
{{< /reader-block >}}

注意，预测值与上面速度和停车距离散点图中的平均模式大致吻合。还要注意，随着速度增加，停车距离的预测区间越来越宽。这反映了原始数据中方差不恒定。

第 9 课将更详细地讨论这类变换。

[视频 4.3：用残差图评估回归假设](https://www.youtube.com/embed/6gY_r3I2hhY)

## 软件帮助 4

以下包含本课各项操作的 Minitab 和 R 命令。

### Minitab 帮助 4：简单线性回归模型假设

#### 饮酒量与肌肉力量

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = strength，x = alcohol。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。
- 显示以 x = alcohol 为横轴的残差图。

#### 血压

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = BP，x = Age。分别用 x = Weight 和 x = Duration 重复分析。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- 为使用 x = Age 的模型[创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，在“Residuals versus the variables”框中单击以将“Weight”绘在横轴上。
- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = BP, x1 = Age，x2 = Weight。
- 为使用 x1 = Age 和 x2 = Weight 的模型[创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，在“Residuals versus the variables”框中单击以将“Duration”绘在横轴上。

#### 轮胎磨损

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = groove，x = mileage。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 钚

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = alpha，x = pluto。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 酒精与烟草

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = Alcohol，x = Tobacco。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。
- 使用 Data > Subset Worksheet 从工作表中排除北爱尔兰。
- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = Alcohol，x = Tobacco（排除北爱尔兰）。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)（排除北爱尔兰）。
- 返回包含北爱尔兰的原始工作表。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Standardized”和“Residuals versus fits”，显示以拟合值为横轴的标准化残差图。

#### 安斯库姆数据

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = y3，x = x3。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 皮肤癌死亡率

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = Mort，x = Lat。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。

#### 短吻鳄

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = weight，x = length。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。

#### 合金腐蚀

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = wgtloss，x = iron。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。

#### 手掌跨度与身高

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = HandSpan，x = Height。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 化学溶液浓度

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = y (concentration)，x = x (time)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 房地产销售

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = SalePrice，x = Sqrfeet。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。

#### 老忠实间歇泉喷发

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = waiting，x = eruption。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Histogram of residuals”和“Normal probability plot of residuals”。

#### 医院感染风险

- 使用 Data > Subset Worksheet 仅选择地区 1 或 2 的医院。
- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = InfctRsk，x = Stay。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Normal probability plot of residuals”。

#### 汽车停车距离

- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = StopDist，x = Speed。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。
- 使用 Calc > Calculator 创建等于 √StopDist 的新响应变量。
- [进行基本回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-basic-regression-analysis)，取 y = √StopDist，x = Speed。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)并选择“Residuals versus fits”，显示以拟合值为横轴的残差图。
- [求响应的置信区间和预测区间](https://online.stat.psu.edu/stat501/Lesson04.html#find-confidence-interval-and-prediction-interval-response)，以预测 Speed = 10、20、30 和 40 时的 StopDist。

{{< reader-block "Note" "译者注" >}}
原文链接的页内锚点缺失，可参见 [Minitab 帮助中的相应步骤](https://online.stat.psu.edu/stat501/Minitab_procedures.html#find-a-confidence-interval-and-a-prediction-interval-for-the-response)。
{{< /reader-block >}}

### R 帮助 4：简单线性回归模型假设

{{< reader-figure src="stat501-l01-rlogo.png" alt="R 标志" >}}

#### 饮酒量与肌肉力量

- 加载 alcoholarm 数据。
- 拟合简单线性回归模型，取 y = strength，x = alcohol。
- 显示模型结果。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。
- 显示以 x = alcohol 为横轴的残差图。

```r
alcoholarm <- read.table("Data_files/alcoholarm.txt", header=T) #change to your file path
attach(alcoholarm)

model <- lm(strength ~ alcohol)
summary(model)

plot(x=alcohol, y=strength,
     xlab="Lifetime consumption of alcohol", ylab="Deltoid muscle strength",
     panel.last = lines(sort(alcohol), fitted(model)[order(alcohol)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

plot(x=alcohol, y=residuals(model),
     xlab="Lifetime consumption of alcohol", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(alcoholarm)
```

#### 血压

- 加载 bloodpress 数据。
- 拟合简单线性回归模型，取 y = BP，x = Age，显示模型结果，并绘制带有简单线性回归线的数据散点图。
- 拟合简单线性回归模型，取 y = BP，x = Weight，显示模型结果，并绘制带有简单线性回归线的数据散点图。
- 拟合简单线性回归模型，取 y = BP，x = Duration，显示模型结果，并绘制带有简单线性回归线的数据散点图。
- 显示使用 x = Age 的模型的残差图，以 Weight 为横轴。
- 拟合多元线性回归模型，取 y = BP、x1 = Age 和 x2 = Weight。
- 显示使用 x1 = Age 和 x2 = Weight 的模型的残差图，以 Duration 为横轴。

{{< reader-block "Note" "译者注" >}}
校订：源帮助说明中的 x = Duration 在本节数据与代码中列名为 Dur；请以代码中的实际列名为准。
{{< /reader-block >}}

```r
bloodpress <- read.table("Data_files/bloodpress.txt", header=T) #change to your file path
attach(bloodpress)

model.1 <- lm(BP ~ Age)
summary(model.1)
plot(x=Age, y=BP,
     xlab="Age (years)", ylab="Diastolic blood pressure (mm Hg)",
     panel.last = lines(sort(Age), fitted(model.1)[order(Age)]))

model.2 <- lm(BP ~ Weight)
summary(model.2)

plot(x=Weight, y=BP,
     xlab="Weight (pounds)", ylab="Diastolic blood pressure (mm Hg)",
     panel.last = lines(sort(Weight), fitted(model.2)[order(Weight)]))

model.3 <- lm(BP ~ Dur)
summary(model.3)

plot(x=Dur, y=BP,
     xlab="Duration of hypertension (years)",
     ylab="Diastolic blood pressure (mm Hg)",
     panel.last = lines(sort(Dur), fitted(model.3)[order(Dur)]))

plot(x=Weight, y=residuals(model.1),
     xlab="Weight (pounds)", ylab="Residuals from model with Age",
     panel.last = abline(h=0, lty=2))

model.12 <- lm(BP ~ Age + Weight)

plot(x=Dur, y=residuals(model.12),
     xlab="Duration of hypertension (years)",
     ylab="Residuals from model with Age and Weight",
     panel.last = abline(h=0, lty=2))

detach(bloodpress)
```

#### 轮胎磨损

- 加载 treadwear 数据。
- 拟合简单线性回归模型，取 y = groove，x = mileage。
- 显示模型结果。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。

```r
treadwear <- read.table("Data_files/treadwear.txt", header=T) #change to your file path
attach(treadwear)

model <- lm(groove ~ mileage)
summary(model)

plot(x=mileage, y=groove,
     xlab="Mileage (1000s of miles)", ylab="Depth of groove (mils)",
     panel.last = lines(sort(mileage), fitted(model)[order(mileage)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(treadwear)
```

#### 钚

- 加载 alphapluto 数据。
- 拟合简单线性回归模型，取 y = alpha，x = pluto。
- 显示模型结果。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。

```r
alphapluto <- read.table("Data_files/alphapluto.txt", header=T) #change to your file path
attach(alphapluto)

model <- lm(alpha ~ pluto)
summary(model)

plot(x=pluto, y=alpha,
     xlab="Plutonium activity (pCi/g)", ylab="Alpha count rate (number per second)",
     panel.last = lines(sort(pluto), fitted(model)[order(pluto)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(alphapluto)
```

#### 酒精与烟草

- 加载 alcoholtobacco 数据。
- 拟合简单线性回归模型，取 y = Alcohol，x = Tobacco。
- 显示模型结果。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。
- 排除北爱尔兰后重新拟合模型。
- 显示排除北爱尔兰后的数据散点图及相应模型的简单线性回归线。
- 显示用全部数据拟合的模型的标准化残差图，以拟合值为横轴。
- 计算北爱尔兰的标准化残差。

```r
alcoholtobacco <- read.table("Data_files/alcoholtobacco.txt", header=T) #change to your file path
attach(alcoholtobacco)

model.1 <- lm(Alcohol ~ Tobacco)
summary(model.1)

plot(x=Tobacco, y=Alcohol,
     xlab="Ave weekly tobacco expenditure (GBP)", 
     ylab="Ave weekly alcohol expenditure (GBP)",
     panel.last = lines(sort(Tobacco), fitted(model.1)[order(Tobacco)]))

plot(x=fitted(model.1), y=residuals(model.1),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

model.2 <- lm(Alcohol ~ Tobacco, subset=Region!="NorthernIreland")

plot(x=Tobacco[Region!="NorthernIreland"], y=Alcohol[Region!="NorthernIreland"],
     xlab="Ave weekly tobacco expenditure (GBP)", 
     ylab="Ave weekly alcohol expenditure (GBP)",
     panel.last = lines(sort(Tobacco), fitted(model.2)[order(Tobacco)]))

plot(x=fitted(model.1), y=rstandard(model.1),
     xlab="Fitted values", ylab="Standardized residuals",
     panel.last = abline(h=0, lty=2))

rstandard(model.1)[Region=="NorthernIreland"] # -2.575075

detach(alcoholtobacco)
```

{{< reader-block "Note" "译者注" >}}
原代码中 model.2 排除了北爱尔兰，但绘制拟合线时仍使用完整的 Tobacco 向量。复现时应使用与 model.2 相同的观测子集进行排序和绘图。
{{< /reader-block >}}

#### 安斯库姆数据

- 加载 anscombe 数据。
- 拟合简单线性回归模型，取 y = y3，x = x3。
- 显示模型结果。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。

```r
anscombe <- read.table("Data_files/anscombe.txt", header=T) #change to your file path
attach(anscombe)

model <- lm(y3 ~ x3)
summary(model)

plot(x=x3, y=y3,
     panel.last = lines(sort(x3), fitted(model)[order(x3)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))
```

{{< reader-block "Note" "译者注" >}}
校订与实测限制：官方 Anscombe 代码块先以 `read.table` 读入数据、再调用 `attach(anscombe)`，但末尾漏了 `detach(anscombe)`；原块照录，未作改动。2026-12-23 在隔离 R 4.6.2 实测时，官方链接 Data_files/anscombe.txt 返回的是 HTML 页面而非数据表，read.table 报“more columns than column names”，原块不能经由该链接运行。本稿没有恢复同版官方文件，也不把下面的替代数据声称为官方同版文件。
{{< /reader-block >}}

为便于复现，下面给出明确标注的可执行替代路径：改用 R 自带的 datasets::anscombe。与原块相比，数据来源是唯一实质改变（加载行替换为 `data(anscombe, package="datasets")`），并在块末补上原块缺失的 `detach(anscombe)`；模型、摘要与两幅图的语句均不变。

```r
data(anscombe, package="datasets")
attach(anscombe)

model <- lm(y3 ~ x3)
summary(model)

plot(x=x3, y=y3,
     panel.last = lines(sort(x3), fitted(model)[order(x3)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(anscombe)
```

{{< reader-block "Note" "替代路径实测" >}}
隔离 R 4.6.2 实测：datasets::anscombe 为 11 行 × 8 列（x1–x4、y1–y4）；第三组 y3 对 x3 的拟合为 $\hat{y}=3.00245455+0.49972727x$，R²=0.66632404，F(1,9)=17.97227582，p=0.002176305，与 Penn State STAT 462 · R Help 4 的[公开参考结果（Internet Archive 2026-10-23 快照）](https://web.archive.org/web/20261023160715/https://online.stat.psu.edu/stat462/node/194/)舍入一致（原课程链接当前返回 404，该快照仅作交叉核对，本页数值以隔离 R 4.6.2 实测为准）。散点图与拟合线显示，第三组除明显偏高的点 (x3=13, y3=12.74) 外，其余 10 点几乎精确落在另一条斜率较缓的直线 $y\approx4.006+0.345x$ 上；残差图中该点的残差约为 +3.24，其余残差约在 −1.16 到 +0.39 之间，并呈系统性的倾斜而非随机散布。因此，不能仅凭回归输出与 R² 认为直线模型对全部数据都合适；残差图提示第三组存在强影响离群点，需要检查其来源与影响。
{{< /reader-block >}}

#### 皮肤癌死亡率

- 加载 skin cancer 数据。
- 拟合简单线性回归模型，取 y = Mort，x = Lat。
- 显示数据散点图和简单线性回归线。

```r
attach(skincancer)

model <- lm(Mort ~ Lat)
plot(x=Lat, y=Mort,
     xlab="Latitude (at center of state)", ylab="Mortality (deaths per 10 million)",
     main="Skin Cancer Mortality versus State Latitude",
     panel.last = lines(sort(Lat), fitted(model)[order(Lat)]))

detach(skincancer)
```

{{< reader-block "Note" "译者注" >}}
校订：官方此处漏列读入语句；原官方代码块照录。下面给出补足读入行后的最小可运行片段：仅新增第一行，其余与原块相同（路径按本地调整）；原块在全新 R 会话中直接运行仍会因缺少读入语句而失败。
{{< /reader-block >}}

```r
skincancer <- read.table("Data_files/skincancer.txt", header=T)
attach(skincancer)

model <- lm(Mort ~ Lat)
plot(x=Lat, y=Mort,
     xlab="Latitude (at center of state)", ylab="Mortality (deaths per 10 million)",
     main="Skin Cancer Mortality versus State Latitude",
     panel.last = lines(sort(Lat), fitted(model)[order(Lat)]))

detach(skincancer)
```

{{< reader-block "Note" "校订片段实测" >}}
2026-12-23 在隔离 R 4.6.2 中以官方 skincancer.txt 实际数据（49 行 × 5 列：State、Lat、Mort、Ocean、Long）运行该片段：加载、模型拟合与绘图完成，无报错，`detach(skincancer)` 后挂载恢复。原官方代码块未改；这里给出的是标明校订的可复制版本。
{{< /reader-block >}}

#### 短吻鳄

- 加载 alligator 数据。
- 拟合简单线性回归模型，取 y = weight，x = length。
- 显示数据散点图和简单线性回归线。

```r
alligator <- read.table("Data_files/alligator.txt", header=T) #change to your file path
attach(alligator)

model <- lm(weight ~ length)

plot(x=length, y=weight, ylim=c(-50, 650),
     panel.last = lines(sort(length), fitted(model)[order(length)]))

detach(alligator)
```

#### 合金腐蚀

- 加载 corrosion 数据。
- 拟合简单线性回归模型，取 y = wgtloss，x = iron。
- 显示数据散点图和简单线性回归线。

```r
corrosion <- read.table("Data_files/corrosion.txt", header=T) #change to your file path
attach(corrosion)

model <- lm(wgtloss ~ iron)

plot(x=iron, y=wgtloss,
     panel.last = lines(sort(iron), fitted(model)[order(iron)]))

detach(corrosion)
```

#### 手掌跨度与身高

{{< reader-block "Note" "译者注" >}}
原文标题为 Hand code and height，实际代码中的 HandSpan 表示手掌跨度。
{{< /reader-block >}}

- 加载 handheight 数据。
- 拟合简单线性回归模型，取 y = HandSpan，x = Height。
- 显示以拟合值为横轴的残差图。

```r
handheight <- read.table("Data_files/handheight.txt", header=T) #change to your file path
attach(handheight)

model <- lm(HandSpan ~ Height)

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(handheight)
```

#### 化学溶液浓度

- 加载 solconc 数据。
- 拟合简单线性回归模型，取 y = y (concentration)，x = x (time)。
- 显示以拟合值为横轴的残差图。

```r
solconc <- read.table("Data_files/solutions_conc.txt") #change to your file path
attach(solconc)

model <- lm(V1 ~ V2)

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(solconc)
```

#### 房地产销售

- 加载 realestate 数据。
- 拟合简单线性回归模型，取 y = SalePrice，x = Sqrfeet。
- 显示以拟合值为横轴的残差图。

{{< reader-block "Note" "译者注" >}}
原文操作说明写作 Sqrfeet，数据文件与下方 R 代码中的变量名为 SqFeet。
{{< /reader-block >}}

```r
realestate <- read.table("Data_files/realestate.txt", header=T) #change to your file path
attach(realestate)

model <- lm(SalePrice ~ SqFeet)

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

detach(realestate)
```

#### 老忠实间歇泉喷发

- 加载 oldfaithful 数据。
- 拟合简单线性回归模型，取 y = waiting，x = eruption。
- 显示残差直方图和正态概率图。

{{< reader-block "Note" "译者注" >}}
校订：源帮助说明中的 y = waiting、x = eruption，在本节数据与代码中实际为 next. ~ duration：waiting 对应 next，eruption 对应 duration；请以代码中的实际列名为准。
{{< /reader-block >}}

```r
oldfaithful <- read.table("Data_files/oldfaithful.txt", header=T) #change to your file path
attach(oldfaithful)

model <- lm(next. ~ duration)

hist(residuals(model), main="", breaks=12)

qqnorm(residuals(model), main="")
qqline(residuals(model))

detach(oldfaithful)
```

#### 医院感染风险

- 加载 infectionrisk 数据。
- 仅选择地区 1 或 2 的医院。
- 拟合简单线性回归模型，取 y = InfctRsk，x = Stay。
- 显示残差的正态概率图。

```r
infectionrisk <- read.table("Data_files/infectionrisk.txt", header=T)
infectionrisk <- infectionrisk[infectionrisk$Region==1 | infectionrisk$Region==2, ]
attach(infectionrisk)

model <- lm(InfctRsk ~ Stay)
qqnorm(residuals(model), main="")
qqline(residuals(model))

detach(infectionrisk)
```

#### 汽车停车距离

- 加载 carstopping 数据。
- 拟合简单线性回归模型，取 y = StopDist，x = Speed。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。
- 创建等于 √StopDist 的新响应变量。
- 拟合简单线性回归模型，取 y = √StopDist，x = Speed。
- 显示数据散点图和简单线性回归线。
- 显示以拟合值为横轴的残差图。
- 使用模型预测 Speed = 10、20、30 和 40 时的 StopDist。

```r
carstopping <- read.table("Data_files/carstopping.txt", header=T) #change to your file path
attach(carstopping)

model <- lm(StopDist ~ Speed)
plot(x=Speed, y=StopDist,
     panel.last = lines(sort(Speed), fitted(model)[order(Speed)]))


plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

sqrtdist <- sqrt(StopDist)

model <- lm(sqrtdist ~ Speed)
plot(x=Speed, y=sqrtdist,
     panel.last = lines(sort(Speed), fitted(model)[order(Speed)]))

plot(x=fitted(model), y=residuals(model),
     xlab="Fitted values", ylab="Residuals",
     panel.last = abline(h=0, lty=2))

predict(model, interval="prediction",
        newdata=data.frame(Speed=c(10, 20, 30, 40)))^2
detach(carstopping)
```
