# 数据结构与算法

> **状态（2026-12-16）：旧标准课程档案，页面已下架，待按新规范重做。** 本文保留历史记录，其中合并讲次、重新编排、代码与原创习题等旧做法不再作为现行依据。现行规范见[课程资料生产规范](authoring.md)。旧稿和归档位置见工作区 `../work/课程制作/data-structures-algorithms/`。

主课为 [MIT 6.006，2020 春](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/)，Erik Demaine、Jason Ku、Justin Solomon。面向已会 Python 和离散数学的自学者。按[讲义与习题课](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/lecture-notes/)编排，保留[作业](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/assignments/)及解答入口。遵循 MIT OCW [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，其他学校资料仅在原资料页供对照。

中文源在 data/textbooks/data-structures-algorithms.yaml。按讲次分为 1–2、3–8、9–10、11–14、15–18、19–20 六篇。当前中文首章覆盖第一篇主要论证。保留先演示、再给规格、用归纳法证明并计算成本的顺序，保留先尝试立即缩容再构造反例的讲法。

| 位置 | 原件与编排 | 核验 |
| --- | --- | --- |
| 1.1–1.3 | [第 1 讲](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec1/) 第 1–4 页。生日配对、正确性、字长模型。补充有限键域，程序直接使用输入前缀 | 空输入与多解用例，检查二次下界适用条件 |
| 1.4–1.5 | [第 2 讲](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec2/) 第 1–3 页。接口、静态数组、链表 | 明确是否存尾指针、是否已知前驱 |
| 1.6–1.8 | 第 2 讲第 3–4 页及[习题课 2](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_r02/) 第 5–7 页。扩容、摊还分析、缩容。补充实现与练习 | 几何和、容量边界及一万次随机增删与列表对照 |

首章是编排稿，尚未独立审校。机器速度表、完整接口实现和原卷仍查原件。
