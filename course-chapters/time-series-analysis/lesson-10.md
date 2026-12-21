## 学习目标 {.unnumbered}

本课讨论重复测量设计（repeated measures designs）的分析，这类分析有时也称为纵向数据（longitudinal data）分析。在这类分析中，我们针对一个通常较短的时间序列比较不同的处理组。

完成本课学习后，你应当能够：

1. 识别重复测量数据的试验设计
2. 识别并解释交互作用项
3. 对重复测量方差分析（ANOVA）建模
4. 识别并解释各种相关结构
5. 比较具有不同相关结构的广义最小二乘（generalized least squares，GLS）模型
6. 估计多项式效应

## 10.1 重复测量与纵向数据 {.unnumbered}

**重复测量（repeated measures）** 一词指在每个试验单元（或受试对象）于多个时间点被测量的试验设计（或观察性研究）。纵向数据（longitudinal data）一词也用于这类数据。

#### 典型设计 {.unnumbered}

试验单元被随机分配到 *g* 种处理之一。每个观测对象都观测到一个较短的时间序列。下面是一个例子：有 3 个处理组，每组 3 个单元，每个单元在 4 个时间点被测量：

| 处理 | 单元 | 时间 1 | 时间 2 | 时间 3 | 时间 4 |
|:---:|:---:|:---:|:---:|:---:|:---:|
| 1 | 1 | 无数据 | 无数据 | 无数据 | 无数据 |
| 1 | 2 | 无数据 | 无数据 | 无数据 | 无数据 |
| 1 | 3 | 无数据 | 无数据 | 无数据 | 无数据 |
| 2 | 4 | 无数据 | 无数据 | 无数据 | 无数据 |
| 2 | 5 | 无数据 | 无数据 | 无数据 | 无数据 |
| 2 | 6 | 无数据 | 无数据 | 无数据 | 无数据 |
| 3 | 7 | 无数据 | 无数据 | 无数据 | 无数据 |
| 3 | 8 | 无数据 | 无数据 | 无数据 | 无数据 |
| 3 | 9 | 无数据 | 无数据 | 无数据 | 无数据 |

在上面给出的示例设计中，我们观测到九条短时间序列，每个试验单元对应一条。分析的重点是确定处理差异，既包括平均水平上的差异，也包括随时间变化的模式上的差异。我们可能还希望刻画总体的时间模式（假定该模式在不同处理之间没有实质差异）。

**例 10.1** 为考察在静脉注射某种药物期间检测静脉炎（phlebitis）的方法，进行了一项实验。静脉炎是静脉血管的炎症。实验采用了三种静脉给药处理。15 只实验动物被随机分为 3 组，每组 n = 5。每组接受一种不同的处理。三种处理为：

- **处理 1**：溶解在用于载药的溶液中的药物
- **处理 2**：仅含载体溶液（不含药物）
- **处理 3**：生理盐水

处理被施加于实验动物的一只耳。变量 y = 接受处理的耳与未接受处理的耳之间的温度差。在给药后的 0 分钟、30 分钟、60 分钟和 90 分钟测量该变量。人们认为，接受处理的耳温度升高可能是静脉炎的早期征兆。

图 10.1 给出三种处理随时间变化的平均响应。总体来看，平均响应随时间上升。可以看到，处理 1 的总体水平更高，而且处理 1 随时间上升的幅度也更大。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l10-phlebitis-interaction-plot.png" alt="图 10.1：静脉炎示例中三种处理平均响应随时间变化的交互作用图" caption="图 10.1：静脉炎示例中三种处理平均响应随时间变化的交互作用图" >}}

### 一个常用模型 {.unnumbered}

分析这些数据的一种方法是方差分析模型

Y = Treatment + Animal(Treatment) + Time + Treatment*Time + Error

- Animal 是一个“随机”因子，假定其均值为 0 且具有未知的常数方差。“随机”是指动物被视为来自更大动物总体的一个随机样本。
- 记号 Animal(Treatment) 表示动物嵌套于处理之中，即不同的动物属于不同的处理组。
- Treatment 因子度量的是，当对所有动物和所有时间取平均时，三种处理的平均响应是否存在差异。
- Time 因子度量的是，当对所有动物和所有处理取平均时，平均响应是否随时间变化。
- Time\*Treatment 交互作用则对“随时间变化的模式是否取决于所采用的特定处理”敏感。
- 假定误差相互独立且服从均值为 0、方差为常数的正态分布。

该例的方差分析结果如下。所有因子在统计上均显著。Treatment 因子的 p 值为 .0001737，显著；Time 因子的 p 值为 .0001117，显著；处理与时间的交互作用的 p 值为 .0207002，也显著。显著的交互作用证实，随时间变化的模式因处理而异。

```text
Error: factor(Animal)
                  Df Sum Sq Mean Sq F value   Pr(>F)    
factor(Treatment)  2  35.38  17.689    19.4 0.000174 ***
Residuals         12  10.94   0.912                     
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Error: Within
                               Df Sum Sq Mean Sq F value   Pr(>F)    
factor(Time)                    3  16.08   5.361    9.27 0.000112 ***
factor(Treatment):factor(Time)  6  10.06   1.677    2.90 0.020700 *  
Residuals                      36  20.82   0.578                     
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

### 模型假设的推论——复合对称 {.unnumbered}

该模型的假设引出另一个假设：理论上，任意两个观测时间点之间的时间间隔所对应的相关性都相等。例如，时间 1 与时间 2 的数据之间的相关性，与时间 1 与时间 3 的数据之间的相关性相同，也与时间 1 与时间 4 的数据之间的相关性相同。这称为**复合对称（compound symmetry）** 假设。

对于每个动物在四个时间点被测量的静脉炎示例，四个时间点测量值的假定相关矩阵具有如下结构

$$
\left(\begin{array}{cccc}1 & \rho & \rho & \rho \\ \rho & 1 & \rho & \rho \\ \rho & \rho & 1 & \rho \\ \rho & \rho & \rho & 1\end{array}\right)
$$

R 和 SAS 提供了更灵活的时间观测相关结构模型，但 Minitab 没有。

### 广义最小二乘 {.unnumbered}

在 R 中，`nlme` 库中的函数 `gls` 可用来指定测量值之间相关性的多种不同结构。对于任一给定的假设，都使用最大似然估计来估计模型参数（包括相关矩阵中的参数）。对每个模型，R 都会计算可用于比较模型的 AIC 和 BIC 统计量。还可以计算“校正后的”方差分析。

要使用 `gls`，必须先使用命令 `library(nlme)`。

关于观测值之间跨时间相关性的假设，可能的选择包括：

- 各时间点方差相等的复合对称（上述假设）
- 完全无结构的一组相关，即不同时间间隔的相关性各不相同，且不具有 ARIMA 结构。这也允许各时间点的方差相等或不相等。
- AR(1) 结构，方差可以相等或不相等
- 一般的 ARIMA 结构

完整列表见 [相关结构类（Correlation Structure Classes）](https://stat.ethz.ch/R-manual/R-patched/library/nlme/html/corClasses.html)。

`gls` 命令的说明见此：[使用广义最小二乘拟合线性模型（Fit Linear Model Using Generalized Least Squares）](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/gls.html)。

静脉炎示例的代码将在本课末尾给出（并加以解释）。

**例 10.2（静脉炎示例再探）** 对静脉炎数据，我们考察了重复测量相关结构的四种可能模型：

- 复合对称
- 完全无结构，且方差可能不等
- 方差相等的 AR(1)
- 方差不相等的 AR(1)

各模型的其他成分与前面相同——处理因子、时间因子、时间与处理的交互作用，以及一个随机动物因子。

> **注意！**
>
> 同时包含非随机项（如处理）和随机项（如动物）的模型，称为混合模型（mixed model）或混合效应模型（mixed effects model）。

R 生成的比较结果汇总如下：

```text
             Model df      AIC      BIC    logLik   Test  L.Ratio p-value
fit.compsym      1 14 162.7072 188.9040 -67.35359                        
fit.nostruct     2 22 172.2292 213.3956 -64.11459 1 vs 2 6.478005  0.5938
fit.ar1          3 14 160.1418 186.3386 -66.07088 2 vs 3 3.912580  0.8649
fit.ar1het       4 17 164.5801 196.3905 -65.29004 3 vs 4 1.561667  0.6681
```

用于重复测量之间相关性的 AR(1) 模型给出的 AIC 和 BIC 统计量最低，不过优势不大。原来的复合对称模型紧随其后。完全无结构（对相关性而言）的模型按 AIC 和 BIC 衡量是最差的。该模型具有最大的对数似然值（这是好事），但对数似然的增加被所需估计的参数数目增加所抵消。

上表还包含基于生成该表的命令中所给模型顺序、依次比较各模型的似然比检验。L. Ratio 列 = −2 ×（对数似然值之差）。该统计量近似服从卡方分布，其 df = DF 之差。一个模型所给的 DF 值是该模型中所有效应所需估计的参数总数。卡方分布用于确定 p 值，以检验新增参数是否等于 0。未能拒绝原假设意味着模型之间没有显著差异。本情形正是如此。

下表比较了我们所尝试的模型中最好的两个模型的方差分析结果。差异不大！在本例中，无论采用哪种跨时间相关模型，我们得到的重要关注因子的结果本质上相同。

```text
Denom. DF: 48 
                               numDF   F-value p-value
(Intercept)                        1  6.599042  0.0134
factor(Treatment)                  2 19.400817  <.0001
factor(Time)                       3  9.270373  0.0001
factor(Treatment):factor(Time)     6  2.900042  0.0171
```

```text
Denom. DF: 48 
                               numDF   F-value p-value
(Intercept)                        1  5.485687  0.0234
factor(Treatment)                  2 17.251192  <.0001
factor(Time)                       3  8.645712  0.0001
factor(Treatment):factor(Time)     6  2.777399  0.0212
```

### 时间的多项式效应 {.unnumbered}

我们可能关心随时间变化的模式是线性的、二次的，等等，以及不同处理在线性趋势、二次趋势等方面是否存在差异。这可以通过对时间使用正交多项式成分来完成。正交多项式（orthogonal polynomial）一语指的是对时间（或任何其他变量）的一种编码，使得各多项式成分（线性、二次、三次等）在统计上相互独立。

回顾本课上面的图形可能会有帮助。我们要做的是刻画随时间变化的趋势模式，并就这些模式对处理进行比较。

在我们的例子中有四个时间点，因此至多可以拟合一个三次多项式来描述四个时间点的平均响应。这是“两点确定一条直线”的推广。在本情形中，四点确定一条三次曲线。然后我们考察各多项式成分的显著性，以描述随时间的趋势；同时还可以考察多项式成分与处理之间的交互作用。

需要注意的是，使用多项式趋势并不会改变时间因子和 Time\*Treatment 的 F 检验的总体结果。我们只是以一种更有结构的方式来看待这四个时间点。

以下输出是 R 对时间指定 3 次正交多项式（三次）并对重复测量间的相关性采用 AR(1) 设定后生成的。

```text
                                               Value Std.Error    t-value      p-value
(Intercept)                                 1.400000 0.2234244  6.2661027 9.821110e-08
factor(Treatment)2                         -1.690000 0.3159698 -5.3486131 2.435872e-06
factor(Treatment)3                         -1.560000 0.3159698 -4.9371813 9.981608e-06
poly(Time, degree = 3)1                     7.759588 1.4520434  5.3439090 2.475810e-06
poly(Time, degree = 3)2                    -1.781572 1.2430736 -1.4331994 1.582826e-01
poly(Time, degree = 3)3                     1.143154 1.1011202  1.0381732 3.043911e-01
factor(Treatment)2:poly(Time, degree = 3)1 -5.854332 2.0534994 -2.8509050 6.408310e-03
factor(Treatment)3:poly(Time, degree = 3)1 -5.992896 2.0534994 -2.9183820 5.341082e-03
factor(Treatment)2:poly(Time, degree = 3)2  1.781572 1.7579715  1.0134250 3.159385e-01
factor(Treatment)3:poly(Time, degree = 3)2  1.239355 1.7579715  0.7049913 4.842227e-01
factor(Treatment)2:poly(Time, degree = 3)3 -1.835974 1.5572191 -1.1790080 2.442063e-01
factor(Treatment)3:poly(Time, degree = 3)3  1.351000 1.5572191  0.8675719 3.899454e-01
```

> **注意！**
>
> - 如上面的静脉炎交互作用图所示，处理 2 和处理 3 都与处理 1 不同。
> - 默认情况下，R 选择按字母或数值顺序最先出现的类别作为基准类别。我们将继续以处理 1 作为默认基准；不过也可以用带 `ref` 选项的 `relevel` 命令更改基准类别。处理 1 的线性成分在统计上显著，而二次和三次效应不显著。

- 前两行给出处理 2 与处理 1、处理 3 与处理 1 的比较。这可以从系数描述末尾的数字看出，也可以从没有处理 1 所在行这一事实看出。
- 接下来的三行给出仅对处理 1 的时间趋势三次多项式中线性、二次和三次成分（按此顺序）的显著性结果。
- 最后六行给出处理与多项式成分之间交互作用的显著性结果。下面两行涉及线性成分：

```text
                                               Value Std.Error   t-value     p-value
factor(Treatment)2:poly(Time, degree = 3)1 -5.854332  2.053499 -2.850905 0.006408310
factor(Treatment)3:poly(Time, degree = 3)1 -5.992896  2.053499 -2.918382 0.005341082
```

这些结果表明线性趋势（斜率）因处理而异。更具体地说，第一行表明处理 1 与处理 2 的斜率不同，第二行表明处理 1 与处理 3 的线性斜率不同。

其余交互作用项在统计上不显著。

在最大似然估计中，由于对时间趋势使用了正交多项式，AIC 和 BIC 值会发生变化。这可能会让人以为模型的拟合得到了改进。事实并非如此。总体拟合和方差分析仍与之前相同，只是似然的尺度受到因子编码尺度的影响。

下面是我们尝试比较原始模型（时间趋势不做结构化处理）与对时间采用正交多项式的模型时得到的结果：

```text
                Model df      AIC      BIC    logLik
fit.ar1polytime     1 14 139.9282 166.1250 -55.96409
fit.ar1             2 14 160.1418 186.3386 -66.07088
```

### 静脉炎示例的 R 代码 {.unnumbered}

本示例的代码如下。代码之后给出解释。

下载以下代码所用的数据：[phlebitis.csv](https://online.stat.psu.edu/stat510/data_files/phlebitis.csv)

```r
phlebitisdata = read.table("phlebitis.csv", header=T, sep=",")
attach(phlebitisdata)
phlebitisdata #This isn’t necessary, but you might want to see the data structure

aov.p = aov(Y~(factor(Treatment)*factor(Time))+Error(factor(Animal)),phlebitisdata )
summary(aov.p)

library(nlme) #activates the nlme library

interaction.plot (Time, factor(Treatment), Y, lty=c(1:3),lwd=2,ylab="mean of Y", xlab="time", trace.label="Treatment")
nestinginfo <- groupedData(Y ~ Treatment | Animal, data= phlebitisdata)
fit.compsym <- gls(Y ~ factor(Treatment)*factor(Time), data=nestinginfo, corr=corCompSymm(, form= ~ 1 | Animal))
fit.nostruct <- gls(Y ~ factor(Treatment)*factor(Time), data=nestinginfo, corr=corSymm(, form= ~ 1 | Animal), weights = varIdent(form = ~ 1 | Time))
fit.ar1 <- gls(Y ~ factor(Treatment)*factor(Time), data=nestinginfo, corr=corAR1(, form= ~ 1 | Animal))
fit.ar1het <- gls(Y ~ factor(Treatment)*factor(Time), data=nestinginfo, corr=corAR1(, form= ~ 1 | Animal), weights=varIdent(form = ~ 1 | Time))
anova(fit.compsym, fit.nostruct, fit.ar1, fit.ar1het) #compares the models
fit.ar1polytime <- gls(Y ~ factor(Treatment)*poly(Time, degree = 3), data=nestinginfo, corr=corAR1(, form= ~ 1 | Animal))

summary(fit.ar1polytime)

anova(fit.compsym)
anova(fit.ar1)
anova(fit.ar1polytime)
anova(fit.ar1polytime, fit.ar1)

detach(phlebitisdata)
```

#### 代码说明 {.unnumbered}

数据保存在名为 phlebitis.csv 的“csv”文件中。数据集包含名为 *Treatment*、*Time*、*Animal* 和 *Y* 的变量。

第一行读取数据，其中指明第一行给出文本变量名，并用“,”分隔数据值。第二行使变量名可供 R 命令使用，最后一行在工作结束后移除它们。接下来的两行在命令行内给出了说明。

`interaction.plot` 命令生成了静脉炎交互作用图。`lty` 参数为 3 种处理指定了线型。例如，如果有四种处理，就把它改为 `lty = c(1:4)`。`lwd = 2` 参数是可选的，它增大线宽。我们这样做是为了确保线型模式（虚线等）能够被看清。

以 `nestinginfo` 开头的命令定义了动物嵌套于处理之中的属性。它创建了一个“新”数据集，该数据集实际上与原数据集相同，但添加了嵌套信息。（嵌套是指不同的受试对象用于另一因子的不同水平之内。）

`gls` 命令定义了一个基本模型，涉及 *Treatment*、*Time* 及其交互作用，同时还包括嵌套结构和相关模型。`factor` 设定命令 R 将 *Time* 和 *Treatment* 当作分类因子，而不是回归型变量。

用于检查结果的常用命令是 `summary` 和 `anova`。

- `summary(object name)`，其中 object name 是某个 `gls` 分析所赋的对象名，将给出 AIC 和 BIC 值以及系数估计。代码中只对最后一个拟合（带多项式趋势）使用了它，但对任何拟合都可以使用。
- `anova(object name)` 将给出该对象名对应的 `gls` 的方差分析。
- `anova(list of object names)`——例如 `anova(fit.compsym, fit.nostruct, fit.ar1, fit.ar1het`——将比较各个模型的 AIC 和 BIC 值。

本课的其他参考资料

- [PSU World Campus STAT 502 第 11 课](https://online.stat.psu.edu/stat502/lesson/11/)
- [UCLA-idre：使用 R 进行重复测量分析（Repeated Measures Analysis with R）](https://stats.oarc.ucla.edu/r/seminars/repeated-measures-analysis-with-r/)
