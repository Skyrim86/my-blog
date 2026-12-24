## 概述

多元线性回归可以推广到处理分类响应变量或计数变量。本课介绍这类模型的基础，具体是 Logistic 回归和泊松回归（Poisson regression），包括模型拟合与推断。

多元线性回归、Logistic 回归和泊松回归都是**广义线性模型（generalized linear models）** 的例子，本课将简要介绍这类模型。

本课最后给出**非线性回归（nonlinear regression）** 的一些例子，具体是指数回归（exponential regression）和人口增长模型（population growth models）。

### 学习目标

完成本课的学习后，你应该能够：

1. 将 Logistic 回归技术应用于响应变量为二元变量的数据集。
2. 将泊松回归技术应用于响应变量为计数变量的数据集。
3. 理解当作用于预测变量的回归函数关于参数非线性时，非线性回归方法的拟合与推断基础。

## T.3.1 - 泊松回归

随机变量 *Y* 的泊松分布（Poisson distribution）在给定取值 *Y* = *y* 时，具有如下概率质量函数（probability mass function）：

$$\begin{equation*}\mathrm{P}(Y=y|\lambda)=\dfrac{e^{-\lambda}\lambda^{y}}{y!},\end{equation*}$$

其中 $y=0,1,2,\ldots$。注意，泊松分布由单一参数 $\lambda$ 刻画，它是所测量事件的平均发生率（mean rate of occurrence）。对于泊松分布，还假定较大的计数（相对于 $\lambda$ 的值而言）是罕见的。

在**泊松回归（Poisson regression）** 中，因变量（*Y*）是服从泊松分布的观测计数。速率 $\lambda$ 由一组 $p-1$ 个预测变量 $\textbf{X}=(X_{1},\ldots,X_{p-1})$ 决定。联系这些量的表达式为

$$\begin{equation*}\lambda=\exp\{\textbf{X}\beta\}.\end{equation*}$$

因此，对观测 *i* 的基本泊松回归模型为

$$\begin{equation*}\mathrm{P}(Y_{i}=y_{i}|\textbf{X}_{i},\beta)=\dfrac{e^{-\exp\{\textbf{X}_{i}\beta\}}\exp\{\textbf{X}_{i}\beta\}^{y_{i}}}{y_{i}!}.\end{equation*}$$

也就是说，在给定一组预测变量的情况下，该分类结果（categorical outcome）服从速率为 $\exp\textbf{X}\beta$ 的泊松分布。对于容量为 *n* 的样本，泊松回归的似然（likelihood）为：

$$\begin{equation*}L(\beta;\textbf{y},\textbf{X})=\prod_{i=1}^{n}\dfrac{e^{-\exp\{\textbf{X}_{i}\beta\}}\exp\{\textbf{X}_{i}\beta\}^{y_{i}}}{y_{i}!}.\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源句在这里把给定预测变量后的结果称为 “the categorical outcome”（分类结果），但同段开头明确说泊松回归的因变量是观测计数（an observed count），前文也把响应变量分为分类变量或计数变量。本译本正文照源译出，此处的 “categorical” 疑为 “count” 之误。
{{< /reader-block >}}

这给出对数似然（log-likelihood）：

$$\begin{equation*}\ell(\beta)=\sum_{i=1}^{n}y_{i}\textbf{X}_{i}\beta-\sum_{i=1}^{n}\exp\{\textbf{X}_{i}\beta\}-\sum_{i=1}^{n}\log(y_{i}!).\end{equation*}$$

最大化似然（或对数似然）没有闭式解，因此需要使用诸如**迭代重加权最小二乘（iteratively reweighted least squares）** 之类的方法来求回归系数的估计 $\hat{\beta}$。一旦得到 $\hat{\beta}$ 的这个值，我们就可以着手定义各种拟合优度（goodness-of-fit）度量和计算残差。下面给出的残差与线性回归中的残差具有相同的用途：当把它们对响应变量作图时，它们有助于识别可疑的数据点。

为了说明这一点，考虑这个例子（[Poisson 模拟数据](https://online.stat.psu.edu/stat501/Data_files/poisson_simulated.txt)）：它是一个容量为 *n* = 30 的模拟数据集，其中响应（*Y*）服从速率为 $\lambda=\exp0.50+0.07X$ 的泊松分布。下面给出响应对预测变量的图。

{{< reader-figure src="stat501-topic3-poisson-output-01.png" alt="图 1：模拟泊松数据的 y 对 x 散点图" caption="图 1：模拟泊松数据的 y 对 x 散点图" >}}

以下给出在 Minitab 中对泊松回归数据的分析：

- 选择 Stat > Regression > Poisson Regression > Fit Poisson Model。
- 在 Response 中选择“y”。
- 选择“x”作为 Continuous predictor。
- 点击 Results，将“Display of results”改为“Expanded tables”。

这会得到如下输出：

**系数**

| Term | Coef | SE Coef | 95% CI | Z-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- | --- |
| Constant | 0.308 | 0.289 | (-0.259, 0.875) | 1.06 | 0.287 |  |
| x | 0.0764 | 0.0173 | (0.0424, 0.1103) | 4.41 | 0.000 | 1.00 |

**回归方程**

y = exp(Y’) Y’ = 0.308 + 0.0764 x

可以看到，*x* 的 Wald 检验 *p* 值为 0.000，表明该预测变量高度显著。

### 偏差检验

偏差（deviance）的变化可以用来检验如下原假设：$\beta$ 的任意一个子集都等于 0。偏差 $D(\hat{\beta})$ 等于 $-2$ 乘以如下两者之差：在极大似然估计处求得的对数似然，与“饱和模型”（saturated model，即为每个观测分别设一个参数、因而完美拟合的理论模型）的对数似然。假设我们要检验 $\beta$ 中有 *r* < *p* 个等于 0。那么偏差检验统计量为：

$$\begin{equation*}G^2=D(\hat{\beta}^{(0)})-D(\hat{\beta}),\end{equation*}$$

其中 $D(\hat{\beta})$ 是拟合（全）模型的偏差，$D(\hat{\beta}^{(0)})$ 是原假设所指定模型在其约简模型的极大似然估计处计算得到的偏差。该检验统计量服从自由度为 $p-r$ 的 $\chi^{2}$ 分布。这一检验步骤与多元线性回归的一般线性 *F* 检验（general linear F test）步骤类似。

为了说明这一点，模拟例子中相关的 Minitab 输出为：

**偏差表**

| Source | DF | Seq Dev | Contribution | Adj Dev | Adj Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Regression | 1 | 20.47 | 42.37% | 20.47 | 20.4677 | 20.47 | 0.000 |
| x | 1 | 20.47 | 42.37% | 20.47 | 20.4677 | 20.47 | 0.000 |
| Error | 28 | 27.84 | 57.63% | 27.84 | 0.9944 |  |  |
| Total | 29 | 48.31 | 100.00% |  |  |  |  |

由于这个例子只有一个预测变量，该表只是给出了 *x* 的偏差检验信息（*p* 值为 0.000），这与前面 Wald 检验的结果（*p* 值为 0.000）一致。（注意：Wald 检验与偏差检验一般*不会*给出完全相同的结果。）偏差表包含以下内容：

- 此例中的零模型（null model）没有预测变量，因此拟合值就是样本均值 $4.233$。零模型的偏差为 $D(\hat{\beta}^{(0)})=48.31$，它显示在偏差表的“Total”行中。
- 拟合模型的偏差为 $D(\hat{\beta})=27.84$，它显示在偏差表的“Error”行中。
- 因此，偏差检验统计量为 $G^2=48.31-27.84=20.47$。
- *p* 值来自自由度为 $2-1=1$ 的 $\chi^{2}$ 分布。

### 拟合优度

拟合模型的总体表现可以用两种不同的卡方检验来衡量。一种是 **Pearson 统计量（Pearson statistic）**

$$\begin{equation*}X^2=\sum_{i=1}^{n}\dfrac{(y_{i}-\exp\{\textbf{X}_{i}\hat{\beta}\})^{2}}{\exp\{\textbf{X}_{i}\hat{\beta}\}}\end{equation*}$$

另一种是**偏差统计量（deviance statistic）**

$$\begin{equation*}D=2\sum_{i=1}^{n}\biggl(y_{i}\log\biggl(\dfrac{y_{i}}{\exp\{\textbf{X}_{i}\hat{\beta}\}}\biggr)-(y_{i}-\exp\{\textbf{X}_{i}\hat{\beta}\})\biggr).\end{equation*}$$

这两种统计量都近似服从自由度为 *n* − *p* 的卡方分布。当检验被拒绝时，说明存在统计上显著的失拟（lack of fit）；否则，没有失拟的证据。

为了说明这一点，模拟例子中相关的 Minitab 输出为：

**拟合优度**

| Test | DF | Estimate | Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- |
| Deviance | 28 | 27.84209 | 0.099436 | 27.84 | 0.473 |
| Pearson | 28 | 26.09324 | 0.93190 | 26.09 | 0.568 |

{{< reader-block "Note" "译者注" >}}
源页 Goodness-of-Fit 表中 Deviance 行的 Mean 印作 0.099436；按同表 Mean=Estimate/DF，该值应为 $27.84209/28=0.99436$。Pearson 行的 $26.09324/28=0.93190$ 正确，同页偏差表 Error 行的 Adj Mean 也为 0.9944；故此处 0.099436 疑为源表排印错误。原表数值与 Chi-Square 27.84、P-Value 0.473 保留，仅在此说明。
{{< /reader-block >}}

较高的 *p* 值表明没有失拟的证据。

**过度离散（overdispersion）** 指的是：观测数据的实际协方差矩阵超过了 $Y|\textbf{X}$ 所指定模型的协方差矩阵。对于泊松分布，均值和方差相等。实践中，数据很少反映这一事实；如果方差大于均值（通常情形就是这样），我们就在泊松回归模型中遇到了过度离散。除检验拟合优度以外，Pearson 统计量也可用来检验过度离散。注意，前面讨论过的 Logistic 回归模型也可以度量过度离散。

---

#### 伪 R²

线性回归中使用的 $R^{2}$ 值也无法推广到泊松回归。一种常用的度量是**伪 $R^{2}$** （pseudo R²），其定义为

$$\begin{equation*}R^{2}=\dfrac{\ell(\hat{\beta_{0}})-\ell(\hat{\beta})}{\ell(\hat{\beta_{0}})}=1-\dfrac{D(\hat{\beta})}{D(\hat{\beta_{0}})},\end{equation*}$$

其中 $\ell(\hat{\beta_{0}})$ 是仅包含截距的模型的对数似然。伪 $R^{2}$ 从 0 取值到 1，其中 1 表示完美拟合。

为了说明这一点，模拟例子中相关的 Minitab 输出为：

**模型摘要**

| Deviance R-Sq | Deviance R-Sq(adj) | AIC |
| --- | --- | --- |
| 42.37% | 40.30% | 124.50 |

回想上文中的数据，$D(\hat{\beta})=27.84$ 且 $D(\hat{\beta}^{(0)})=48.31$，因此：

$$\begin{equation*}R^{2}=1-\dfrac{27.84}{48.31}=0.4237.\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源文把伪 $R^{2}$ 同时写成 $\bigl(\ell(\hat{\beta_{0}})-\ell(\hat{\beta})\bigr)/\ell(\hat{\beta_{0}})$ 与 $1-D(\hat{\beta})/D(\hat{\beta_{0}})$。按本课对偏差的定义 $D(\beta)=-2\bigl(\ell(\beta)-\ell_{\text{sat}}\bigr)$，两式只在饱和模型的对数似然为零时才相等，对含计数观测的泊松回归一般并不成立。本页 Minitab 输出的 Deviance R-Sq 与后一式一致（$1-27.84/48.31=0.4237$）；前一个等式仍照源保留。
{{< /reader-block >}}

---

#### 原始残差

**原始残差（raw residual）** 是实际响应与模型估计值之差。回想一下，泊松随机变量的方差等于均值。因此，我们预计残差的方差是不相等的。这会给原始残差的解释带来困难，但它仍然被使用。原始残差的公式为

$$\begin{equation*}r_{i}=y_{i}-\exp\{\textbf{X}_{i}\beta\}.\end{equation*}$$

---

#### Pearson 残差

**Pearson 残差（Pearson residual）** 通过除以标准差来校正原始残差中不相等的方差。Pearson 残差的公式为

$$\begin{equation*}p_{i}=\dfrac{r_{i}}{\sqrt{\hat{\phi}\exp\{\textbf{X}_{i}\beta\}}},\end{equation*}$$

其中

$$\begin{equation*}\hat{\phi}=\dfrac{1}{n-p}\sum_{i=1}^{n}\frac{(y_{i}-\exp\{\textbf{X}_{i}\hat{\beta}\})^{2}}{\exp\{\textbf{X}_{i}\hat{\beta}\}}.\end{equation*}$$

$$\hat{\phi}$$ 是**离散参数（dispersion parameter）** ，用于帮助控制过度离散。

---

#### 偏差残差

**偏差残差（deviance residual）** 也很常用，因为这些残差的平方和就是偏差统计量。偏差残差的公式为

$$\begin{equation*}d_{i}=\texttt{sgn}(y_{i}-\exp\{\textbf{X}_{i}\hat{\beta}\})\sqrt{2\biggl\{y_{i}\log\biggl(\dfrac{y_{i}}{\exp\{\textbf{X}_{i}\hat{\beta}\}}\biggr)-(y_{i}-\exp\{\textbf{X}_{i}\hat{\beta}\})\biggr\}}.\end{equation*}$$

下面两张图给出了模拟例子中 Pearson 残差和偏差残差对拟合值的图。

{{< reader-figure src="stat501-topic3-poisson-output-04.png" alt="图 2：Pearson 残差对拟合值的图" caption="图 2：Pearson 残差对拟合值的图" >}}

{{< reader-figure src="stat501-topic3-poisson-output-03.png" alt="图 3：偏差残差对拟合值的图" caption="图 3：偏差残差对拟合值的图" >}}

这些图看起来对泊松拟合是良好的。还可以产生进一步的诊断图；当面对多个预测变量时，也可以采用模型选择技术。

---

#### 帽子值

**帽子矩阵（hat matrix）** 的作用与线性回归情形中相同——衡量每个观测对模型总体拟合的影响。帽子值（hat values）$h_{i,i}$ 是帽子矩阵的对角元素

$$\begin{equation*}H=\textbf{W}^{1/2}\textbf{X}(\textbf{X}\textbf{W}\textbf{X})^{-1}\textbf{X}\textbf{W}^{1/2},\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源式排作 $\textbf{H}=\textbf{W}^{1/2}\textbf{X}(\textbf{X}\textbf{W}\textbf{X})^{-1}\textbf{X}\textbf{W}^{1/2}$，其中 $\textbf{X}\textbf{W}\textbf{X}$ 和其后的 $\textbf{X}$ 未写转置；按通常定义，广义线性模型的帽子矩阵为 $\textbf{H}=\textbf{W}^{1/2}\textbf{X}(\textbf{X}^{\textrm{T}}\textbf{W}\textbf{X})^{-1}\textbf{X}^{\textrm{T}}\textbf{W}^{1/2}$（本课前面的第 13 课 Logistic 回归一节也使用带转置的写法）。本译本保留源式原文，仅在此说明。
{{< /reader-block >}}

其中 **W** 是一个 $n\times n$ 对角矩阵，其对角线上的值为 $\exp\textbf{X}_{i}\hat{\beta}$。和以前一样，如果 $h_{i,i}>2p/n$，则帽子值（杠杆值，leverage）很大。

---

#### 学生化残差

最后，我们还可以报告前面某些残差的学生化（Studentized）版本。**学生化 Pearson 残差（Studentized Pearson residual）** 由下式给出

$$\begin{equation*}sp_{i}=\dfrac{p_{i}}{\sqrt{1-h_{i,i}}}\end{equation*}$$

而**学生化偏差残差（Studentized deviance residual）** 由下式给出

$$\begin{equation*}sd_{i}=\dfrac{d_{i}}{\sqrt{1-h_{i, i}}}.\end{equation*}$$

为了说明这一点，模拟例子中相关的 Minitab 输出为：

**异常观测的拟合值与诊断**

| Obs | y | Fit | SE Fit | 95% CI | Resid | Std Resid | Del Resid | HI | Cook’s D |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | 10.000 | 4.983 | 0.452 | (4.171, 5.952) | 1.974 | 2.02 | 2.03 | 0.040969 | 0.11 |
| 21 | 6.000 | 8.503 | 1.408 | (6.147, 11.763) | -0.907 | -1.04 | -1.02 | 0.233132 | 0.15 |

**异常观测的拟合值与诊断**

| Obs | DFITS |  |  |
| --- | --- | --- | --- |
| 8 | 0.474408 | R |  |
| 21 | -0.540485 |  | X |

R large residual X Unusual X

此输出中的默认残差（在 Minitab 的 Regression Options 下设定）是偏差残差，因此观测 8 的偏差残差为 1.974、学生化偏差残差为 2.02；而观测 21 的杠杆（h）为 0.233132。

## T.3.2 - 多分类型回归

> **注意！** 本节材料比前面几课更技术化。它是作为更高级主题的介绍而提供的；考虑到材料的这种技术性质，在本课程背景下可以把它视为可选内容。

在二元 Logistic 回归中，我们只有两个可能的结果。对于**多分类型（polytomous）Logistic 回归**，我们将考虑可能有 *k* > 2 个结果的情形。（注意：有时也会使用 *polychotomous* 一词，但请注意它实际上并不是一个词！）

{{< reader-block "Note" "译者注" >}}
源文称 “polychotomous” 实际上不是一个词；但 Merriam-Webster、Collins 等英语词典均收录该词。本译本正文照源保留原说法，仅在此提请读者核对。
{{< /reader-block >}}

### 名义 Logistic 回归

多元名义 Logistic 回归模型（有时称为**多项 Logistic 回归模型（multinomial logistic regression model）** ）由下式给出：

$$\begin{equation}\pi_{j}=\left\{\begin{array}{ll}\dfrac{\exp(\textbf{X}\beta_{j})}{1+\sum_{j=2}^{k}\exp(\textbf{X}\beta_{j})} & \text{j=2,...,k} \\ \\ \dfrac{1}{1+\sum_{j=2}^{k}\exp(\textbf{X}\beta_{j})}& \text{j=1} \end{array} \right.\end{equation}$$

其中 $\pi_{j}$ 再次表示概率，而不是那个无理数。注意，*k* − 1 个组各自有一套 $\beta$ 值。此外，由于 $\sum_{j=1}^{k}\pi_{j}=1$，我们把第 1 组的 $\beta$ 值设为 0（这就是我们所说的**参照组（reference group）** ）。注意，当 *k* = 2 时，我们就回到了二元 Logistic 回归。

$\pi_{j}$ 是一个观测落入这 *k* 个类别之一的概率。名义 Logistic 回归模型的似然为：

$$\begin{align*}L(\beta;\textbf{y},\textbf{X})&=\prod_{i=1}^{n}\prod_{j=1}^{k}\pi_{i,j}^{y_{i,j}}(1-\pi_{i,j})^{1-y_{i,j}},\end{align*}$$

其中下标 $(i,j)$ 表示第 $i^{\textrm{th}}$ 个观测属于第 $j^{\textrm{th}}$ 组。这给出对数似然：

$$\begin{equation*}\ell(\beta)=\sum_{i=1}^{n}\sum_{j=1}^{k}y_{i,j}\pi_{i,j}.\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源文把多项 Logistic 回归的似然写成 $\prod_i\prod_j\pi_{i,j}^{y_{i,j}}(1-\pi_{i,j})^{1-y_{i,j}}$，与二元 Logistic 回归的似然同形；而下一行的对数似然写成 $\sum_i\sum_j y_{i,j}\pi_{i,j}$，各项缺少对数。通常的多项分布似然为 $\prod_i\prod_j\pi_{i,j}^{y_{i,j}}$，对数似然为 $\sum_i\sum_j y_{i,j}\log\pi_{i,j}$。本译本照源保留这两式，仅在此提示。
{{< /reader-block >}}

最大化似然（或对数似然）没有闭式解，所以使用诸如迭代重加权最小二乘之类的方法来求回归系数的估计 $\hat{\beta}$。

**优势比（odds ratio）** $\theta$ 等于 1 时作为比较的基准。若 $\theta=1$，则响应与预测变量之间没有关联。若 $\theta>1$，则所指因子水平的成功优势更高（对于连续预测变量，则是在其更高的取值处成功优势更高）。若 $\theta<1$，则所指因子水平的成功优势更低（对于连续预测变量，则是在其更高的取值处成功优势更低）。离 1 越远的取值表示关联程度越强。对于名义 Logistic 回归，在预测变量的两个不同水平（比如 $\textbf{X}_{(1)}$ 和 $\textbf{X}_{(2)}$）处，成功优势为：

$$\begin{equation*}\theta=\dfrac{(\pi_{j}/\pi_{1})|_{\textbf{X}=\textbf{X}_{(1)}}}{(\pi_{j}/\pi_{1})|_{\textbf{X}=\textbf{X}_{(2)}}}.\end{equation*}$$

二元 Logistic 回归中讨论的许多步骤，经过适当修改后都可以推广到名义 Logistic 回归。

### 有序 Logistic 回归

对于有序 Logistic 回归，我们和名义 Logistic 回归一样再次考虑 *k* 个可能结果，区别在于顺序是有意义的。多元有序 Logistic 回归模型如下：

$$\begin{equation}\sum_{j=1}^{k^{*}}\pi_{j}=\dfrac{\exp(\beta_{0,k^{*}}+\textbf{X}\beta)}{1+\exp(\beta_{0,k^{*}}+\textbf{X}\beta)}\end{equation}$$

其中 $k^{*}\leq k$，$\pi_{1}\leq\pi_{2},\leq \ldots,\leq\pi_{k}$，并且 $\pi_{j}$ 仍表示概率。注意，这个模型是概率的累积和，它只涉及改变线性回归部分的截距（因此 $\beta$ 现在是 (*p* − 1) 维的，而 **X** 是 $n\times(p-1)$，使得该矩阵的第一列不是全 1 列）。此外，$\sum_{j=1}^{k}\pi_{j}=1$ 仍然成立。

$\pi_{j}$ 仍是一个观测落入 *k* 个类别之一的概率，但我们受到上面方程所写模型的约束。有序 Logistic 回归模型的似然为：

$$\begin{align*}L(\beta;\textbf{y},\textbf{X})&=\prod_{i=1}^{n}\prod_{j=1}^{k}\pi_{i,j}^{y_{i,j}}(1-\pi_{i,j})^{1-y_{i,j}},\end{align*}$$

其中下标 (*i*, *j*) 表示第 $i^{\textrm{th}}$ 个观测属于第 $j^{\textrm{th}}$ 组。这给出对数似然：

$$\begin{equation*}\ell(\beta)=\sum_{i=1}^{n}\sum_{j=1}^{k}y_{i,j}\pi_{i,j}.\end{equation*}$$

注意，这与名义 Logistic 回归的似然完全相同。因此，最大化同样没有闭式解，所以我们仍借助迭代重加权最小二乘之类的步骤。

对于有序 Logistic 回归，使用**比例优势模型（proportional odds model）** 来确定优势比。同样，优势比 $\theta$ 为 1 是两个预测变量水平（比如 $\textbf{X}_{(1)}$ 与 $\textbf{X}_{(2)}$）之间比较的基准。对每个预测变量只计算一个参数和一个优势比。假设我们想计算 $\textbf{X}_{(1)}$ 相对于 $\textbf{X}_{(2)}$ 的优势。若 $\theta=1$，则响应与这两个预测变量之间没有关联。若 $\theta>1$，则预测变量 $\textbf{X}_{(1)}$ 的成功优势更高。若 $\theta<1$，则预测变量 $\textbf{X}_{(1)}$ 的成功优势更低。离 1 越远的取值表示关联程度越强。对于有序 Logistic 回归，优势比利用累积概率及其补集，由下式给出：

$$\begin{equation*}\theta=\dfrac{\sum_{j=1}^{k^{*}}\pi_{j}|_{\textbf{X}=\textbf{X}_{(1)}}/(1-\sum_{j=1}^{k^{*}}\pi_{j})|_{\textbf{X}=\textbf{X}_{(1)}}}{\sum_{j=1}^{k^{*}}\pi_{j}|_{\textbf{X}=\textbf{X}_{(2)}}/(1\sum_{j=1}^{k^{*}}\pi_{j})|_{\textbf{X}=\textbf{X}_{(2)}}}.\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源式分母中第二处写作 $/(1\sum_{j=1}^{k^{*}}\pi_{j})$，缺少减号；按分子与另一处分母的写法，此处应为 $/(1-\sum_{j=1}^{k^{*}}\pi_{j})$。本译本保留源式原文，仅在此标明。
{{< /reader-block >}}

## T.3.3 - 广义线性模型

到目前为止我们考虑过的所有回归模型（包括多元线性、Logistic 和泊松回归）都属于一类称为**广义线性模型（generalized linear models）** 的模型。（事实上，一个更“广义”的回归模型框架称为**一般回归模型（general regression models）** ，它包括任何参数回归模型。）广义线性模型给出了普通最小二乘回归的一个推广：它通过**连接函数（link function）** （记为 $g(\cdot)$）把**随机项（random term）** （响应 *Y*）与**系统项（systematic term）** （线性预测变量 $\textbf{X}\beta$）联系起来。具体而言，我们有如下关系

$$\begin{equation*}\mathrm{E}(Y)=\mu=g^{-1}(\textbf{X}\beta),\end{equation*}$$

因此 $g(\mu)=\textbf{X}\beta$。一些常见的连接函数如下：

> **恒等连接（identity link）** ：
>
> $$\begin{equation*}g(\mu)=\mu=\textbf{X}\beta,\end{equation*}$$
>
> 它用于传统线性回归。

> **logit 连接（logit link）** ：
>
> $$\begin{align*}&g(\mu)=\log\biggl(\frac{\mu}{1-\mu}\biggr)=\textbf{X}\beta\\&\Rightarrow\mu=\frac{e^{\textbf{X}\beta}}{1+e^{\textbf{X}\beta}},\end{align*}$$
>
> 它用于 Logistic 回归。

> **对数连接（log link）** ：
>
> $$\begin{align*}&g(\mu)=\log(\mu)=\textbf{X}\beta\\&\Rightarrow\mu=e^{\textbf{X}\beta},\end{align*}$$
>
> 它用于泊松回归。

> **probit 连接（probit link）** ：
>
> $$\begin{align*}&g(\mu)=\Phi^{-1}(\mu)=\textbf{X}\beta\\&\Rightarrow\mu=\Phi(\textbf{X}\beta),\end{align*}$$
>
> 其中 $\Phi(\cdot)$ 是标准正态分布的累积分布函数。这种连接函数有时也称为 **normit 连接（normit link）** 。它也可以用于 Logistic 回归。

> **互补双对数连接（complementary log-log link）** ：
>
> $$\begin{align*}&g(\mu)=\log(-\log(1-\mu))=\textbf{X}\beta\\&\Rightarrow\mu=1-\exp\{-e^{\textbf{X}\beta}\},\end{align*}$$
>
> 它也可用于 Logistic 回归。这种连接函数有时也称为 **gompit 连接（gompit link）** 。

> **幂连接（power link）** ：
>
> $$\begin{align*}&g(\mu)=\mu^{\lambda}=\textbf{X}\beta\\&\Rightarrow\mu=(\textbf{X}\beta)^{1/\lambda},\end{align*}$$
>
> 其中 $\lambda\neq 0$。它用于我们并不探讨的其他回归（例如伽马回归（gamma regression）和逆高斯回归（inverse Gaussian regression））。

此外，方差通常是均值的函数，常写作

$$\begin{equation*}\mathrm{Var}(Y)=V(\mu)=V(g^{-1}(\textbf{X}\beta)).\end{equation*}$$

随机变量 *Y* 被假定服从**指数族（exponential family）** 分布，其密度可以写成如下形式

$$\begin{equation*}q(y;\theta,\phi)=\exp\biggl\{\dfrac{y\theta-b(\theta)}{a(\phi)}+c(y,\phi)\biggr\},\end{equation*}$$

其中 $a(\cdot)$、$b(\cdot)$ 和 $c(\cdot)$ 是指定的函数，$\theta$ 是与分布均值有关的一个参数，$\phi$ 称为**离散参数**。许多概率分布都属于指数族。例如，正态分布用于传统线性回归，二项分布用于 Logistic 回归，泊松分布用于泊松回归。其他指数族分布会导出**伽马回归（gamma regression）** 、**逆高斯（正态）回归（inverse Gaussian (normal) regression）** 和**负二项回归（negative binomial regression）** ，这里仅举几例。

未知参数 $\beta$ 通常用极大似然技术（特别是使用迭代重加权最小二乘）、贝叶斯方法或**拟似然（quasi-likelihood）** 方法来估计。拟似然是一个与对数似然函数具有相似性质的函数，最常用于计数或二元数据。具体而言，对于随机变量 *Y* 的一个实现值 *y*，它定义为

$$\begin{equation*}Q(\mu;y)=\int_{y}^{\mu}\dfrac{y-t}{\sigma^{2}V(t)}dt,\end{equation*}$$

其中 $\sigma^{2}$ 是一个**尺度参数（scale parameter）** 。还有一些检验使用似然比统计量来进行模型开发，以确定是否可以剔除某些预测变量。

## T.3.4 - 非线性回归

到目前为止我们讨论过的所有模型都是关于参数线性的（即关于 beta 线性）。例如，多项式回归通过使用预测变量的较高次幂来为数据中的弯曲建模。然而，最终的回归模型仍然只是这些较高次预测变量的线性组合。

现在，我们感兴趣的是研究**非线性回归（nonlinear regression）** 模型：

$$\begin{equation*}Y=f(\textbf{X},\beta)+\epsilon,\end{equation*}$$

其中 **X** 是一个 *p* 维预测变量向量，$\beta$ 是一个 *k* 维参数向量，$f(\cdot)$ 是某个已知的回归函数，$\epsilon$ 是误差项，其分布可能是正态的，也可能不是。注意，参数向量的维数不再必然是预测变量个数加一。非线性回归模型的一些例子是：

$$\begin{align*}y_{i}&=\frac{e^{\beta_{0}+\beta_{1}x_{i}}}{1+e^{\beta_{0}+\beta_{1}x_{i}}}+\epsilon_{i} \\ y_{i}&=\frac{\beta_{0}+\beta_{1}x_{i}}{1+\beta_{2}e^{\beta_{3}x_{i}}}+\epsilon_{i} \\ y_{i}&=\beta_{0}+(0.4-\beta_{0})e^{-\beta_{1}(x_{i}-5)}+\epsilon_{i}.\end{align*}$$

不过，有些非线性模型实际上被称为**本质线性（intrinsically linear）** 模型，因为它们可以通过简单的变换变成关于参数线性的模型。例如：

$$\begin{equation*}Y=\frac{\beta_{0}X}{\beta_{1}+X}\end{equation*}$$

可以改写为

$$\begin{align*}\frac{1}{Y}&=\frac{1}{\beta_{0}}+\frac{\beta_{1}}{\beta_{0}}\frac{1}{X}\\&=\theta_{0}+\theta_{1}\frac{1}{X},\end{align*}$$

它关于变换后的参数 $\theta_{0}$ 和 $\theta_{1}$ 是线性的。在这类情形中，把模型变换成线性形式通常会提供更好的推断步骤和置信区间，但必须认识到这种变换对误差分布的影响。

### 非线性最小二乘

回到不可能把模型变换成线性形式的情形，考虑如下设定

$$\begin{equation*}Y_{i}=f(\textbf{X}_{i},\beta)+\epsilon_{i},\end{equation*}$$

其中 $\epsilon_{i}$ 是独立同分布（iid）的正态变量，均值为 0，方差为常数 $\sigma^{2}$。对于这种设定，我们可以依靠本课程中发展起来的一些最小二乘理论。对于其他非正态误差项，则需要采用不同的技术。

首先令

$$\begin{equation*}Q=\sum_{i=1}^{n}(y_{i}-f(\textbf{X}_{i},\beta))^{2}.\end{equation*}$$

为了求出

$$\begin{equation*}\hat{\beta}=\arg\min_{\beta}Q,\end{equation*}$$

我们首先求 *Q* 对每个 $\beta_{j}$ 的偏导数，然后令每个偏导数等于 0，并把参数 $\beta_{k}$ 分别替换为 $\hat{\beta}_{k}$。要求解的方程关于参数估计 $\hat{\beta}_{k}$ 是非线性的，即使是最简单的情形通常也很难求解。因此，经常采用迭代数值方法。更大的困难还在于，可能存在多个解！

非线性最小二乘估计的算法包括：

- **牛顿法（Newton’s method）** ：是一种基于梯度方法的经典方法，但它在计算上可能颇具挑战性，并且非常依赖良好的起始值。
- **Gauss-Newton 算法（Gauss-Newton algorithm）** ：是牛顿法的一种修正，它给出牛顿法本应得到的解的一个良好近似，但不能保证收敛。
- **Levenberg-Marquardt 方法（Levenberg-Marquardt method）** ：可以处理其他方法产生的计算困难，但可能需要对一个调节参数（tuning parameter）的最优值进行繁琐的搜索。

## T.3.5 - 指数回归示例

一种简单的非线性模型是**指数回归模型（exponential regression model）**

$$\begin{equation*}y_{i}=\beta_{0}+\beta_{1}\exp(\beta_{2}x_{i,1}+\ldots+\beta_{p+1}x_{i,1})+\epsilon_{i},\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源式在求和的两端都写成了 $x_{i,1}$：$\beta_{2}x_{i,1}+\ldots+\beta_{p+1}x_{i,1}$。按公式中 $\beta_{p+1}$ 的记号（模型含 $p$ 个预测变量），后一项的下标应为 $x_{i,p}$。本译本照源保留原式，仅在此说明。
{{< /reader-block >}}

其中 $\epsilon_{i}$ 是独立同分布的正态变量，均值为 0，方差为常数 $\sigma^{2}$。注意，如果 $\beta_{0}=0$，那么对两边取自然对数后，上式就是本质线性的。

指数回归大概是最简单的非线性回归模型之一。常常使用指数回归的一个例子是，把某种物质的浓度（响应）与经过的时间（预测变量）联系起来。

为了说明，考虑 Kutner、Nachtsheim 和 Neter 的 *Applied Linear Regression Models*（第 4 版）第 514 页上的[出院后长期康复](https://online.stat.psu.edu/stat501/Data_files/recovery.txt)例子。响应变量 *Y* 是长期康复的预后指数（prognostic index），预测变量 *X* 是住院天数。所提出的模型是双参数指数模型：

$$\begin{equation*}Y_{i}=\theta_{0}\exp(\theta_{1}X_i)+\epsilon_{i},\end{equation*}$$

其中 $\epsilon_i$ 是方差恒定的独立正态变量。

我们将使用 Minitab 的非线性回归程序，用 Gauss-Newton 算法来估计 $\theta_0$ 和 $\theta_1$。不过在此之前，我们必须找到 $\theta_0$ 和 $\theta_1$ 的初始值。一种做法是注意到，可以通过取自然对数把响应函数线性化：

$$\begin{equation*}\log(\theta_{0}\exp(\theta_{1}X_i)) = \log(\theta_{0}) + \theta_{1}X_i.\end{equation*}$$

因此，我们可以以 $\log(Y)$ 为响应、$X$ 为预测变量拟合一个简单线性回归模型；截距（$4.0372$）给出 $\log(\theta_{0})$ 的估计，斜率（$-0.03797$）给出 $\theta_{1}$ 的估计。（然后我们计算 $\exp(4.0372)=56.7$ 来估计 $\theta_0$。）

#### Minitab：非线性回归模型

现在我们可以拟合非线性回归模型：

1. 选择 Stat > Regression > Nonlinear Regression，将 prog 选为响应变量，并在“Expectation Function”下点击“Use Catalog”。
2. 在 Catalog 对话框中，选择含 1 个预测变量、2 个参数的“Exponential”函数，点击 OK 进入“Choose Predictors”对话框。
3. 选择 days 作为“Actual predictor”，点击 OK 返回 Catalog 对话框；此时“Expectation Function”框中应当显示“Theta1 * exp( Theta2 * days )”。
4. 点击“Parameters”，在“Theta1”旁键入“56.7”，在“Theta2”旁键入“-0.038”，点击 OK 返回 Nonlinear Regression 对话框。
5. 点击“Options”，确认 Minitab 将使用 Gauss-Newton 算法（另一个选项是 Levenberg-Marquardt），然后点击 OK 返回 Nonlinear Regression 对话框。
6. 点击“Graphs”，确认 Minitab 将产生含数据的拟合曲线图，点击 OK 返回 Nonlinear Regression 对话框。
7. 点击 OK，得到如下输出：

**非线性回归：Prog = Theta1 \* exp(Theta2 \* days)**

**方法**

| Algorithm | Gauss-Newton |
| --- | --- |
| Max iterations | 200 |
| Tolerance | 0.00001 |

**参数的起始值**

| Parameter | Value |
| --- | --- |
| Theta1 | 56.7 |
| Theta2 | -0.038 |

**方程**

prog = 58.6066 * exp(-0.0395865 * days)

**参数估计**

| Parameter | Estimate | SE Estimate |
| --- | --- | --- |
| Theta1 | 58.6066 | 1.47216 |
| Theta2 | 0.0396 | 0.00171 |

prog = Theta1 * exp(Theta2 * days)

{{< reader-block "Note" "译者注" >}}
“参数估计”表中 Theta2 的估计印作 `0.0396`，没有负号；但同页“方程”写作 `prog = 58.6066 * exp(-0.0395865 * days)`，前面的起始值也写作 `-0.038`。按上下文，表中的 Theta2 估计应为 $-0.0396$。本译本照源保留表中数字，仅在此提示。
{{< /reader-block >}}

#### 摘要

| Iterations | 5 |
| --- | --- |
| Final SSE | 49.4593 |
| DFE | 13 |
| MSE | 3.80456 |
| S | 1.95053 |

{{< reader-figure src="stat501-topic3-fitted-line-prog-versus-days.png" alt="图 4：康复数据的 prog 对 days 拟合线图" caption="图 4：康复数据的 prog 对 days 拟合线图" >}}

## T.3.6 - 人口增长示例

### 人口普查数据

人口向某个渐近值（asymptote）增长的一个简单模型是 Logistic 模型

$$\begin{equation*}y_{i}=\dfrac{\beta_{1}}{1+\exp(\beta_{2}+\beta_{3}x_{i})}+\epsilon_{i},\end{equation*}$$

其中 $y_{i}$ 是时刻 $x_{i}$ 的人口规模，$\beta_{1}$ 是人口向其增长的渐近值，$\beta_{2}$ 反映时刻 *x* = 0 时的人口规模（相对于其渐近规模），而 $\beta_{3}$ 控制人口增长率。

我们把这个模型拟合到美国 1790 年至 1990 年的人口普查数据（[US Census data](https://online.stat.psu.edu/stat501/Data_files/us_census.txt)，以百万为单位）（见下表）。

| year | population |
| --- | --- |
| 1790 | 3.929 |
| 1800 | 5.308 |
| 1810 | 7.240 |
| 1820 | 9.638 |
| 1830 | 12.866 |
| 1840 | 17.069 |
| 1850 | 23.192 |
| 1860 | 31.443 |
| 1870 | 39.818 |
| 1880 | 50.156 |
| 1890 | 62.948 |
| 1900 | 75.995 |
| 1910 | 91.972 |
| 1920 | 105.711 |
| 1930 | 122.775 |
| 1940 | 131.669 |
| 1950 | 150.697 |
| 1960 | 179.323 |
| 1970 | 203.302 |
| 1980 | 226.542 |
| 1990 | 248.710 |

这些数据绘图如下（见下图），图中的线表示 Logistic 人口增长模型的拟合。

{{< reader-figure src="stat501-topic3-census-plot-01.png" alt="图 5：人口普查数据的 population 对 year 拟合线图" caption="图 5：人口普查数据的 population 对 year 拟合线图" >}}

为了把 Logistic 模型拟合到美国人口普查数据，我们需要参数的起始值。在非线性最小二乘估计中，选择合理的起始值通常很重要，而这通常需要对模型结构有一定的洞察。我们知道 $\beta_{1}$ 代表渐近人口。上图中的数据显示，1990 年美国人口约为 2.50 亿，而且看起来并未接近渐近值；因此，为了不把外推做得太超出数据范围，我们取 $\beta_{1}$ 的起始值为 350。把时间缩放成 $x_{1}=0$ 在 1790 年、且时间单位为 10 年，会比较方便。

然后，把 $\beta_{1}=350$ 和 $x=0$ 代入模型，使用数据中的值 $y_{1}=3.929$，并假定误差为 0，我们得到

$$\begin{equation*}3.929=\dfrac{350}{1+\exp(\beta_{2}+\beta_{3}(0))}.\end{equation*}$$

解出 $\beta_{2}$，便得到该参数的一个合理起始值：

$$\begin{align*}\exp(\beta_{2})&=\dfrac{350}{3.929}-1\\ \beta_{2}&=\log\biggl(\frac{350}{3.929}-1\biggr)\approx 4.5.\end{align*}$$

最后，回到数据：在时刻 *x* = 1（即在 1800 年进行的第二次人口普查）时，人口为 $y_{2}=5.308$。利用这个值，连同前面确定的 $\beta_{1}$ 和 $\beta_{2}$ 的起始值，并再次令误差为 0，我们有

$$\begin{equation*}5.308=\dfrac{350}{1+\exp(4.5+\beta_{3}(1))}.\end{equation*}$$

解出 $\beta_{3}$，得到

$$\begin{align*}\exp(4.5+\beta_{3})&=\frac{350}{5.308}-1\\ \beta_{3}&=\log\biggl(\dfrac{350}{5.308}-1\biggr)-4.5\approx -0.3.\end{align*}$$

因此，我们现在有了所用非线性最小二乘算法的起始值。下面是用 Minitab 拟合该模型（使用 Gauss-Netwon）得到的输出：

- 选择 Stat > Regression > Nonlinear Regression
- 将“population”选为 Response
- 在 Expectation Function 下的“Edit directly”框中键入：beta1/(1+exp(beta2+beta3*(year-1790)/10))
- 点击 Parameters，并键入上面指定的值（350、4.5 和 -0.3）

可以看到，这些起始值使算法收敛，且得到的值与我们的猜测相差不远。

{{< reader-block "Note" "译者注" >}}
源文此处把 Gauss-Newton 拼作 “Gauss-Netwon”；稍后“失拟”一小节的 “pure errror” 也把 error 拼错。本译本按正确词义译出，特此记录。
{{< /reader-block >}}

**方程**

population = 389.166/(1+exp(3.99035 - 0.22662 * (year - 1790) / 10))

**参数估计**

| Parameter | Estimate | SE Estimate |
| --- | --- | --- |
| beta1 | 389.166 | 30.8120 |
| beta2 | 3.990 | 0.0703 |
| beta3 | -0.227 | 0.0109 |

population = beta1/(1 + exp(beta2 + beta3 * (year - 1790) / 10))

### 失拟

没有重复观测。

Minitab 无法进行基于纯误差（pure error）的失拟检验。

### 摘要

| Iterations | 8 |
| --- | --- |
| Final SSE | 356.400 |
| DFE | 18 |
| MSE | 19.8000 |
| S | 4.44972 |

下面给出残差对年份的图。

{{< reader-figure src="stat501-topic3-census-plot-03.png" alt="图 6：人口普查数据的残差对 year 图" caption="图 6：人口普查数据的残差对 year 图" >}}

可以看到，我们选择的 Logistic 函数形式确实抓住了这些数据的大体特征，但一些细微差别似乎没有被很好地刻画。由于有迹象表明存在某种周期性行为，可以考虑研究纳入相关误差（correlated errors）的模型，或者也许纳入三角函数（trigonometric functions）的模型。

---

## 软件帮助：泊松与非线性回归

接下来的小节介绍本课各步骤的 Minitab 和 R 命令。

---

### Minitab 帮助：泊松与非线性回归

#### 医院康复（指数回归）

- 选择 Calc > Calculator 创建 log(prog) 变量。
- 通过拟合 log(prog) 对 days 的简单线性回归模型，得到非线性模型参数的起始值。
- 选择 Stat > Regression > Nonlinear Regression，使用这些起始值对数据拟合非线性回归模型。在“Response”框中填入 prog，在标有“Edit directly”的框中键入“Theta1 * exp(Theta2 * days)”。在点击 OK 之前，点击“Parameters”，为 Theta1 输入起始值 56.7，为 Theta2 输入起始值 -0.038。
- 默认会生成 prog 对 days 的散点图，并加上基于非线性回归模型的拟合线。

#### 美国人口普查数据（人口增长非线性回归）

- 通过观察 population 对 year 的散点图的特征，得到非线性模型参数的起始值。
- 选择 Stat > Regression > Nonlinear Regression，使用这些起始值对数据拟合非线性回归模型。在“Response”框中填入 population，在标有“Edit directly”的框中键入“beta1 / (1 + exp(beta2 + beta3 * (year - 1790) / 10))”。在点击 OK 之前，点击“Parameters”，为 Theta1 输入起始值 56.7，为 Theta2 输入起始值 -0.038。
- 默认会生成 population 对 year 的散点图，并加上基于非线性回归模型的拟合线。
- 在 Regression 对话框中点击“OK”之前，点击“Graphs”，并把 year 放入“Residuals versus the variables”框中。

{{< reader-block "Note" "译者注" >}}
此小节第二条的末尾照抄了上一个（医院康复）例子的 “enter 56.7 ... Theta1 and -0.038 ... Theta2”；但本小节的模型是 `beta1/(1+exp(beta2+beta3*(year-1790)/10))`，正文 T.3.6 给出的起始值为 beta1 = 350、beta2 = 4.5、beta3 = −0.3。这里按源保留，读者应以 T.3.6 的说明为准。
{{< /reader-block >}}

#### 泊松示例（泊松回归）

- 选择 Graph > Scatterplot 创建数据的散点图。
- 选择 Stat > Regression > Poisson Regression > Fit Poisson Model，在“Response”框中放入 y，在“Continuous predictors”框中放入 x。在点击“OK”之前，点击“Results”，并在“Display of results”中选择“Expanded tables”。
- 在 Regression 对话框中点击“OK”之前，点击“Graphs”并选择“Residuals versus Fits”，用偏差残差创建残差图。要改为 Pearson 残差，点击 Regression 对话框中的“Options”，并在“Residuals for diagnostics”中选择“Pearson”。

---

## R 帮助：泊松与非线性回归

{{< reader-figure src="stat501-topic3-rlogo.png" alt="R 标志" caption="R 标志" >}}

#### 医院康复（指数回归）

- 加载 recovery 数据。
- 创建 log(prog) 变量。
- 通过拟合 log(prog) 对 days 的简单线性回归模型，得到非线性模型参数的起始值。
- 使用这些起始值对数据拟合非线性回归模型。
- 创建 prog 对 days 的散点图，并加上基于非线性回归模型的拟合线。

```r
recovery <- read.table("Data_files/recovery.txt", header=T)
attach(recovery)
logprog <- log(prog)
summary(lm(logprog ~ days))

exp(4.037159) 
model.1 <- nls(prog ~ theta1 * exp(theta2 * days),
start=list(theta1=56.7, theta2=-0.038))
summary(model.1)

plot(x=days, y=prog,
panel.last = lines(sort(days), fitted(model.1)[order(days)]))
detach(recovery)
```

#### 美国人口普查数据（人口增长非线性回归）

- 加载 census 数据。
- 通过观察 population 对 year 的散点图的特征，得到非线性模型参数的起始值。
- 使用这些起始值对数据拟合非线性回归模型。
- 创建 population 对 year 的散点图，并加上基于非线性回归模型的拟合线。
- 创建残差图。

```r
census <- read.table("Data_files/us_census.txt", header=T)
attach(census)
plot(x=year, y=population)
log(350/3.929-1)
log(350/5.308-1) - log(350/3.929-1) 
model.1 <- nls(population ~ beta1 / (1 + exp(beta2 + beta3 * (year - 1790) / 10)),
start=list(beta1=350, beta2=4.5, beta3=-0.3))
summary(model.1)

plot(x=year, y=population,
panel.last = lines(sort(year), fitted(model.1)[order(year)]))
plot(x=year, y=residuals(model.1),
panel.last = abline(h=0, lty=2))
detach(census)
```

#### 泊松示例（泊松回归）

- 加载 poisson 数据。
- 创建数据的散点图。
- 拟合 y 对 x 的泊松回归模型。
- 基于渐近正态性，以及基于对最小二乘估计曲面作剖面（profiling），计算回归参数的 95% 置信区间。
- 创建 y 对 x 的散点图，并加上基于泊松回归模型的拟合线。
- 对 x 进行似然比（或偏差）检验。
- 计算偏差残差平方和与 Pearson 残差平方和，并基于卡方拟合优度检验计算 *p* 值。
- 计算泊松回归的伪 $R^2$。
- 使用 Pearson 残差和偏差残差创建残差图。
- 计算帽子值（杠杆值）和学生化残差。

{{< reader-block "Note" "译者注" >}}
源文说 `confint(model.1)` 依据对“least-squares estimation surface”作剖面；对 Poisson 回归的 GLM，`confint()` 默认按剖面（似然）计算，并非最小二乘曲面。紧随其后的代码注释也使用了同一措辞，按源保留；此处只作提示。
{{< /reader-block >}}

```r
poisson <- read.table("Data_files/poisson_simulated.txt", header=T)
attach(poisson)
plot(x=x, y=y)
model.1 <- glm(y ~ x, family="poisson")
summary(model.1)

confint.default(model.1) # based on asymptotic normality
confint(model.1) # based on profiling the least-squares estimation surface
plot(x=x, y=y,
panel.last = lines(sort(x), fitted(model.1)[order(x)]))
anova(model.1, test="Chisq")

sum(residuals(model.1, type="deviance")^2) 
model.1$deviance
pchisq(model.1$deviance, 28, lower.tail=F) 
sum(residuals(model.1, type="pearson")^2)
pchisq(sum(residuals(model.1, type="pearson")^2), 28, lower.tail=F) 
1-model.1$deviance/model.1$null.deviance 
plot(fitted(model.1), residuals(model.1, type="pearson"))
plot(fitted(model.1), residuals(model.1, type="deviance"))
summary(influence.measures(model.1))

residuals(model.1)[8] 
rstudent(model.1)[8] 
detach(poisson)
```
