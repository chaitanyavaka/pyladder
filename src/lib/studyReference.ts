import { skillDocumentation } from './skillDocumentation'

const algebra = 'https://openstax.org/books/algebra-and-trigonometry-2e/pages/'
const arithmetic = 'https://openstax.org/books/prealgebra-2e/pages/'
const statistics = 'https://openstax.org/books/introductory-statistics-2e/pages/'
const dataStructures = 'https://opendatastructures.org/ods-python/'
const algorithms = 'https://cp-algorithms.com/'
const python = 'https://docs.python.org/3.14/'
const ml = 'https://developers.google.com/machine-learning/crash-course/'
const sklearn = 'https://scikit-learn.org/stable/modules/'
const usaco = 'https://usaco.guide/'
const course = 'https://huggingface.co/learn/llm-course/'

const topics: [RegExp, string][] = [
  [/equivalent fractions/i, arithmetic + '4-1-visualize-fractions'],
  [/circumference|circle formulas|area of a circle|role of pi/i, arithmetic + '9-5-solve-geometry-applications-circles-and-irregular-figures'],
  [/floating.point|rounding errors/i, python + 'tutorial/floatingpoint.html'],
  [/rounding (?:up|down)|floor\/ceil/i, python + 'library/math.html#math.ceil'],
  [/leap year|birthday|days between dates/i, python + 'library/datetime.html#date-objects'],
  [/combin(?:e|ing) counts by key|grouping values by a key/i, python + 'library/collections.html'],
  [/^mean$|^median$|^mode$|central tendency/i, statistics + '2-5-measures-of-the-center-of-the-data'],
  [/logarithm|log base|base.2 log/i, algebra + '6-3-logarithmic-functions'],
  [/place value|base b digits|positional number systems|least significant/i, arithmetic + '1-1-introduction-to-whole-numbers'],
  [/prime numbers|not prime|prime factori|trial division/i, arithmetic + '2-5-prime-factorization-and-the-least-common-multiple'],
  [/modular arithmetic|remainder modulo|remainder.*negative/i, python + 'reference/expressions.html#binary-arithmetic-operations'],
  [/cumulative sums?|prefix totals?|prefix\) sum|partial sums.*whole array|sum\(l\.\.r\)/i, usaco + 'silver/prefix-sums'],
  [/cache.*grid coordinates|path-count base cases|paths\(r, c\)/i, algorithms + 'dynamic_programming/intro-to-dp.html'],
  [/growth of nested loops|drop constants|how often the innermost|halve.*log|halv\w*.*log|o\(log n\) loops/i, dataStructures + '1_Introduction.html'],

  [/quadrant|coordinate plane|cartesian coordinates|x.axis|y.axis/i, arithmetic + '11-1-use-the-rectangular-coordinate-system'],
  [/sign of (?:a|the) number|positive and negative (?:values|numbers)|absolute value|number line/i, arithmetic + '3-1-introduction-to-integers'],
  [/special cases.*zero|boundary value|edge cases? (?:first|such)|off.by.one/i, 'https://istqb.org/wp-content/uploads/2025/10/Boundary-Value-Analysis-white-paper.pdf'],
  [/greatest common divisor|euclid|least common multiple|\bgcd\b|\blcm\b/i, algorithms + 'algebra/euclid-algorithm.html'],
  [/sieve of eratosthenes|sieve.*prime|mark.*multiples/i, algorithms + 'algebra/sieve-of-eratosthenes.html'],
  [/exponentiation by squaring|binary exponentiation|fast power/i, algorithms + 'algebra/binary-exp.html'],
  [/arithmetic series|arithmetic progression|sum of (?:the )?first|triangular numbers/i, algebra + '13-4-series-and-their-notations'],
  [/quotient|remainder|divisibility|divisor|place value/i, arithmetic + '2-4-find-multiples-and-factors'],
  [/right triangle|pythagor|hypotenuse/i, arithmetic + '9-3-use-properties-of-angles-triangles-and-the-pythagorean-theorem'],
  [/percentage|percent increase|percent decrease/i, arithmetic + '6-2-solve-general-applications-of-percent'],
  [/standard deviation|variance|quartile|outliers|\biqr\b/i, statistics + '2-7-measures-of-the-spread-of-the-data'],
  [/\b(?:mean|median|mode)\b.*(?:average|median|mean|mode|weighted)|central tendency|weighted average/i, statistics + '2-5-measures-of-the-center-of-the-data'],
  [/bayes|conditional probability|independent events/i, statistics + '3-3-two-basic-rules-of-probability'],
  [/count.*combinations|counting outcomes|permutations|choose k|combinatorial/i, algebra + '13-5-counting-principles'],
  [/confusion|false positives?|false negatives?|classification threshold/i, ml + 'classification/thresholding'],
  [/\brecall\b|f1.score|harmonic mean|^(?:precision|accuracy)$/i, ml + 'classification/accuracy-precision-recall'],
  [/cosine similarity|dot product|direction.*magnitudes?/i, ml + 'embeddings/obtaining-embeddings'],
  [/cross.entropy|log.loss|softmax|logits/i, ml + 'neural-networks/multi-class'],
  [/gradient descent|learning rate|mean squared error|\bmse\b/i, ml + 'linear-regression/gradient-descent'],
  [/gini impurity|decision tree|information gain/i, sklearn + 'tree.html'],
  [/cluster cent(?:er|re)|k.means|silhouette/i, sklearn + 'clustering.html'],
  [/nearest neighbou?r|\bknn\b/i, sklearn + 'neighbors.html'],
  [/causal mask|self.attention|multi.head attention|key.value cache/i, course + 'chapter1/4'],
  [/tokenization|tokenizer|byte.pair|\bbpe\b/i, course + 'chapter6/5'],
  [/inverted index|posting lists?/i, 'https://www.elastic.co/docs/solutions/search/full-text/how-full-text-works'],
  [/tf.idf|inverse document frequency/i, sklearn + 'generated/sklearn.feature_extraction.text.TfidfTransformer.html'],
  [/bm25/i, 'https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity'],
  [/ndcg/i, sklearn + 'generated/sklearn.metrics.ndcg_score.html'],
  [/ranking metrics|precision at k/i, sklearn + 'model_evaluation.html#ranking-metrics'],
  [/prefix sum|running sum.*range/i, usaco + 'silver/prefix-sums'],
  [/sliding window|two pointers|opposite ends/i, usaco + 'silver/two-pointers'],
  [/binary search|search interval|monotone predicate/i, algorithms + 'num_methods/binary_search.html'],
  [/breadth.first|bfs layers|unweighted shortest/i, algorithms + 'graph/breadth-first-search.html'],
  [/depth.first|\bdfs\b/i, algorithms + 'graph/depth-first-search.html'],
  [/topological|in.degree|dependency order/i, algorithms + 'graph/topological-sort.html'],
  [/dijkstra|distance relaxation|nonnegative edge/i, algorithms + 'graph/dijkstra.html'],
  [/binary tree|tree height|subtree|preorder|postorder/i, dataStructures + '6_Binary_Trees.html'],
  [/priority queue|min.heap|max.heap|heap invariant/i, dataStructures + '10_Heaps.html'],
  [/hash(?:ing| table| collision| map)/i, dataStructures + '5_Hash_Tables.html'],
  [/asymptotic|big.o|growth rate|time complexity/i, dataStructures + '1_Introduction.html'],
  [/memoiz|overlapping subproblems|recurrence relation|dynamic programming/i, algorithms + 'dynamic_programming/intro-to-dp.html'],
  [/bitmask|bit mask|xor|bits? toggle/i, algorithms + 'algebra/bit-manipulation.html'],
]

const moduleResources: Record<string, string> = {
  output: python + 'tutorial/inputoutput.html',
  variables: python + 'tutorial/introduction.html#using-python-as-a-calculator',
  conditionals: python + 'tutorial/controlflow.html#if-statements',
  loops: python + 'tutorial/controlflow.html#for-statements',
  strings: python + 'library/stdtypes.html#text-sequence-type-str',
  lists: python + 'tutorial/datastructures.html#more-on-lists',
  'dicts-sets': python + 'tutorial/datastructures.html#dictionaries',
  comprehensions: python + 'tutorial/datastructures.html#list-comprehensions',
  functions: python + 'tutorial/controlflow.html#more-on-defining-functions',
  'scope-closures': python + 'tutorial/classes.html#python-scopes-and-namespaces',
  recursion: python + 'tutorial/controlflow.html#defining-functions',
  errors: python + 'tutorial/errors.html#handling-exceptions',
  'files-json': python + 'tutorial/inputoutput.html#reading-and-writing-files',
  regex: python + 'howto/regex.html',
  oop: python + 'tutorial/classes.html',
  'oop-advanced': python + 'tutorial/classes.html#inheritance',
  'iterators-generators': python + 'tutorial/classes.html#generators',
  'decorators-context': python + 'library/contextlib.html',
  pythonic: python + 'tutorial/datastructures.html#looping-techniques',
  sorting: dataStructures + '11_Sorting_Algorithms.html',
  'arrays-hashing': dataStructures + '5_Hash_Tables.html',
  'two-pointers': usaco + 'silver/two-pointers',
  'sliding-window': usaco + 'silver/two-pointers',
  'stack-queue': python + 'tutorial/datastructures.html#using-lists-as-stacks',
  'binary-search': algorithms + 'num_methods/binary_search.html',
  'linked-list': dataStructures + '3_Linked_Lists.html',
  backtracking: usaco + 'bronze/complete-rec',
  trees: dataStructures + '6_Binary_Trees.html',
  tries: dataStructures + '13_Data_Structures_Integers.html',
  heaps: dataStructures + '10_Heaps.html',
  graphs: dataStructures + '12_Graphs.html',
  'advanced-graphs': algorithms + 'graph/dijkstra.html',
  'greedy-intervals': usaco + 'silver/greedy-sorting',
  'dynamic-programming': algorithms + 'dynamic_programming/intro-to-dp.html',
  'dp-2d': algorithms + 'dynamic_programming/intro-to-dp.html',
  'bit-manipulation': algorithms + 'algebra/bit-manipulation.html',
  'matrix-geometry': arithmetic + '11-1-use-the-rectangular-coordinate-system',
  'numpy-basics': 'https://numpy.org/doc/stable/user/absolute_beginners.html',
  'linear-algebra': 'https://numpy.org/doc/stable/reference/routines.linalg.html',
  'stats-probability': statistics + '3-introduction',
  pandas: 'https://pandas.pydata.org/docs/user_guide/10min.html',
  'ml-from-scratch': ml + 'linear-regression',
  'ml-evaluation': sklearn + 'model_evaluation.html',
  'trees-ensembles': sklearn + 'ensemble.html',
  unsupervised: sklearn + 'clustering.html',
  'neural-nets': ml + 'neural-networks',
  'deep-learning-blocks': ml + 'neural-networks',
  'nlp-llm': course + 'chapter1/4',
  transformers: course + 'chapter1/4',
  'retrieval-rag': ml + 'embeddings',
  'llm-apps': python + 'library/json.html',
  agents: 'https://huggingface.co/learn/agents-course/unit1/tools',
}

export function studyReference(skill: string, group: 'concepts' | 'math', moduleId?: string) {
  const specific = topics.find(([pattern]) => pattern.test(skill))
  if (specific) return specific[1]
  if (group === 'concepts') {
    const programmingReference = skillDocumentation(skill, moduleId)
    if (programmingReference) return programmingReference
  }
  return moduleId ? moduleResources[moduleId] : undefined
}
