const python = 'https://docs.python.org/3.14/'
const numpy = 'https://numpy.org/doc/stable/'
const pandas = 'https://pandas.pydata.org/docs/'
const expressions = 'reference/expressions.html#'
const statements = 'reference/simple_stmts.html#'
const controlFlow = 'tutorial/controlflow.html#'
const dataStructures = 'tutorial/datastructures.html#'
const types = 'library/stdtypes.html#'
const builtinTypes = new Set(['dict', 'list', 'range', 'set', 'str', 'tuple'])

function builtinDocumentation(name: string) {
  return (builtinTypes.has(name) ? types : 'library/functions.html#') + name
}

const numpyFunctions = new Set([
  'abs', 'all', 'allclose', 'any', 'arange', 'argmax', 'argmin', 'argsort', 'array', 'asarray',
  'average', 'bincount', 'broadcast_to', 'ceil', 'clip', 'column_stack', 'concatenate', 'copy',
  'cos', 'cumsum', 'diag', 'dot', 'einsum', 'exp', 'eye', 'floor', 'full', 'full_like', 'hstack',
  'isclose', 'isfinite', 'isnan', 'linspace', 'log', 'log1p', 'log2', 'logaddexp', 'matmul', 'max',
  'maximum', 'mean', 'median', 'min', 'minimum', 'nanmean', 'ndim', 'nonzero', 'ones', 'ones_like',
  'outer', 'pad', 'percentile', 'repeat', 'reshape', 'round', 'sign', 'sin', 'sort', 'sqrt', 'stack',
  'std', 'sum', 'take', 'tile', 'transpose', 'unique', 'var', 'vstack', 'where', 'zeros', 'zeros_like',
  'linalg.det', 'linalg.inv', 'linalg.lstsq', 'linalg.norm', 'linalg.solve',
])

const rules: [RegExp, string][] = [
  [/\b(?:caching decorator|lru_cache)\b/i, 'library/functools.html#functools.lru_cache'],
  [/\breduce\s*\(|\b(?:initial accumulator|starting accumulator)\b/i, 'library/functools.html#functools.reduce'],
  [/\b(?:date\.fromisoformat|timedelta|weekday|strftime|isoformat)\b|\.days\b/i, 'library/datetime.html'],
  [/\b(?:appendleft|popleft|deque)\b/i, 'library/collections.html#collections.deque'],
  [/\b(?:most_common|Counter)\b/, 'library/collections.html#collections.Counter'],
  [/\b(?:move_to_end|od\.popitem|OrderedDict)\b/, 'library/collections.html#collections.OrderedDict'],
  [/\bcombinations\s*\(|\bcartesian product\b/i, 'library/itertools.html'],
  [/\b(?:property|setter|read.only computed propert(?:y|ies))\b/i, 'library/functions.html#property'],
  [/\bclassmethod\b/, 'library/functions.html#classmethod'],
  [/__(?:len|eq|abs|sub|add|mul)__/i, 'reference/datamodel.html#special-method-names'],
  [/\b(?:decorator syntax|@decorator)\b/i, 'reference/compound_stmts.html#function-definitions'],
  [/\b(?:indentation)\b/i, 'reference/lexical_analysis.html#indentation'],
  [/\b(?:comments?)\b/i, 'reference/lexical_analysis.html#comments'],
  [/\b(?:true|false|truthy|falsy|truthiness|boolean flags?|whether a collection is empty)\b/i, types + 'truth-value-testing'],
  [/^None$/i, 'library/constants.html#None'],
  [/\b(?:not in (?:lst|nums|values)|in seen|membership|sub in s)\b|\b\w+\s+in\s+["']/i, expressions + 'membership-test-operations'],
  [/\b(?:dictionary|dict)\s+(?:get|lookup)|\b\w+\.get\(|\.(?:items|keys|values)\(\)|\bkey.value pairs\b|\blook up a callable by a key\b/i, types + 'mapping-types-dict'],
  [/\b(?:intersection|set difference|set union|symmetric difference)\b|\.add\(/i, types + 'set-types-set-frozenset'],
  [/\b(?:signed|stepped|descending|fixed.step|nested)\s+ranges?\b|\bexcluded stop\b|\brange in descending order\b/i, types + 'range'],
  [/\b(?:read input|input reads|numbers from one input line)\b/i, 'library/functions.html#input'],
  [/\b(?:printing|print calls?)\b/i, 'library/functions.html#print'],
  [/\b(?:case|whitespace)\b.*(?:lower\(\)|upper\(\)|strip\(\))|(?:^|\s)(?:strip|upper|lower)\(\)|\.is(?:upper|lower)\(\)|\bchange case\b/i, types + 'string-methods'],
  [/\b(?:adding|extract|remove)\b.*\b(?:decimal )?digit\b|%|^\*\*|^\+ - \* \//i, expressions + 'binary-arithmetic-operations'],
  [/\(\s*\)\s+to group/i, expressions + 'parenthesized-forms'],
  [/\[[^\]]+:[^\]]*\]/, expressions + 'slicings'],
  [/\b[\w.]+\[\s*-?[\w].*?\]|\b(?:index an entry|index the endpoints|position of each character|row and column bounds)\b/i, expressions + 'subscriptions'],

  [/\b(?:reverse=True|comparator|input order among tied values)\b/i, 'howto/sorting.html'],
  [/\b(?:default parameter values|default parameters?)\b/i, controlFlow + 'default-argument-values'],
  [/\b(?:pass arguments by name|keyword-only|named parameters)\b/i, controlFlow + 'keyword-only-arguments'],
  [/\b(?:starred target|copy intermediate snapshots|node\.left, node\.right)\b|[*+/-]=|^\[(?:1|0|True|False)\]\s*\*/i, statements + 'assignment-statements'],
  [/\band\s*\/\s*or\b/i, expressions + 'boolean-operations'],
  [/\bchained comparisons?\b|^[<>]\s+on\b/i, expressions + 'comparisons'],
  [/^else:/i, controlFlow + 'if-statements'],
  [/\bfor\b.*\belse\b/i, controlFlow + 'else-clauses-on-loops'],
  [/\bchange a number.s sign\b|\bnegat(?:e|ing|ion)\b|\bunary\b|^-x$/i, expressions + 'unary-arithmetic-and-bitwise-operations'],
  [/\b(?:compare|comparison)\b|==|!=|>=|<=|^[<>]$/i, expressions + 'comparisons'],
  [/^(?:and|or|not)$|\bboolean (?:operation|operator|condition|logic)s?\b|\bshort.circuit\b|\btruthiness\b/i, expressions + 'boolean-operations'],
  [/\b(?:f-strings?|formatted string literals?)\b/i, 'tutorial/inputoutput.html#formatted-string-literals'],
  [/\b(?:format specifiers?|decimal places?|field width|align(?:ment|ing)|padding fields?)\b|\{[^{}]*:[^{}]*\}/i, 'library/string.html#format-specification-mini-language'],
  [/\b(?:escape sequences?|raw strings?|string literals?|comments?)\b|\\[ntr"\\]/i, 'reference/lexical_analysis.html#string-and-bytes-literals'],
  [/\b(?:binary shift|bitwise|left shift|right shift|bit mask|xor)\b|<<|>>/i, expressions + 'shifting-operations'],
  [/\b(?:floor division|integer division|remainder|modulo|arithmetic|exponentiation)\b|\/\/|^\*\*$/i, expressions + 'binary-arithmetic-operations'],
  [/\b(?:conditional expression|ternary)\b|\bif\b.+\belse\b.+\bexpression\b/i, expressions + 'conditional-expressions'],
  [/\b(?:if|elif)\b|\bconditions?\b/i, controlFlow + 'if-statements'],
  [/\b(?:break|continue)\b/i, controlFlow + 'break-and-continue-statements'],
  [/\bwhile\b/i, 'reference/compound_stmts.html#the-while-statement'],
  [/\b(?:for loops?|nested loops?|looping|for\s+\w+\s+in)\b/i, controlFlow + 'for-statements'],
  [/\b(?:comprehensions?|nested list|build a grid.shaped table)\b/i, dataStructures + 'list-comprehensions'],
  [/\b(?:dict|dictionary|dictionaries|mapping)\b/i, dataStructures + 'dictionaries'],
  [/\b(?:hash set|set membership|set union|set intersection|set difference)\b/i, dataStructures + 'sets'],
  [/\b(?:slic(?:e|ing)|index(?:ing|es)|subscript|suffix of a list|read neighboring entries)\b|\[\s*[-\w]*\s*:/i, expressions + 'slicings'],
  [/\b(?:unpack|unpacking|swapping|swap two)\b/i, statements + 'assignment-statements'],
  [/\b(?:class(?:es)?|subclass(?:es)?|inheritance|instance attributes|constructor|node references|attributes?|self)\b|__init__|__str__|__repr__/i, 'tutorial/classes.html#class-objects'],
  [/\b(?:global|nonlocal|closure|closures|scope)\b/i, 'tutorial/classes.html#python-scopes-and-namespaces'],
  [/\b(?:yield|generators?|lazy iterators?)\b/i, 'tutorial/classes.html#generators'],
  [/\b(?:raise|exception|except|finally|try\/except)\b/i, 'tutorial/errors.html#handling-exceptions'],
  [/\b(?:context manager|with statement)\b/i, 'reference/compound_stmts.html#the-with-statement'],
  [/\b(?:default arguments?|parameter defaults?)\b/i, controlFlow + 'default-argument-values'],
  [/\b(?:keyword arguments?|kwargs|named arguments?)\b/i, controlFlow + 'keyword-arguments'],
  [/\b(?:positional arguments?|variable arguments?|variadic arguments?|args)\b/i, controlFlow + 'arbitrary-argument-lists'],
  [/\b(?:lambda)\b/i, controlFlow + 'lambda-expressions'],
  [/\b(?:def|functions?|recursive|recursion)\b/i, controlFlow + 'defining-functions'],
  [/\breturn\b/i, statements + 'the-return-statement'],
  [/\b(?:sort|sorting|sorted|ordering)\b/i, 'howto/sorting.html'],
  [/\b(?:files?|UTF-8)\b/i, 'tutorial/inputoutput.html#reading-and-writing-files'],
  [/\b(?:regex|regular expression|capture groups?|pattern matching)\b/i, 'library/re.html'],
  [/\b(?:append|pop|insert|extend|list operations?|mutable)\b/i, dataStructures + 'more-on-lists'],
  [/\b(?:string|strings|text|characters|letters|tokens|capitalize|lowercase|uppercase)\b/i, types + 'text-sequence-type-str'],
  [/\b(?:variables?|assign(?:ment|ing)?|update|accumulate|counter|counting)\b/i, statements + 'assignment-statements'],
  [/\b(?:lists?|sequences?|tuples?|rows|columns)\b/i, types + 'sequence-types-list-tuple-range'],
]

const libraryNames = /(?:^|[^.\w])(collections|itertools|functools|heapq|bisect|re|json|datetime|math|statistics|contextlib|tempfile|pathlib|operator|copy|decimal|string)\s*\.|(?:^|\s)(?:from|import)\s+(collections|itertools|functools|heapq|bisect|re|json|datetime|math|statistics|contextlib|tempfile|pathlib|operator|copy|decimal|string)\b/i
const builtins = /(?:^|[^.\w])(abs|all|any|bool|callable|chr|dict|divmod|enumerate|filter|float|format|getattr|input|int|isinstance|issubclass|iter|len|list|map|max|min|next|open|ord|pow|print|property|range|repr|reversed|round|set|slice|sorted|str|sum|super|tuple|type|zip)\s*\(/
const textMethods = /\.(split|rsplit|splitlines|join|strip|lstrip|rstrip|lower|upper|casefold|title|capitalize|replace|startswith|endswith|find|rfind|maketrans|translate|isalnum|isalpha|isdigit|isspace|isupper|islower|zfill|rjust|ljust|center|count)\s*\(/

function pandasDocumentation(skill: string) {
  if (/groupby|grouping|group totals|aggregate|value.counts/i.test(skill)) return 'user_guide/groupby.html'
  if (/fillna|dropna|ffill|isna|missing|duplicates/i.test(skill)) return 'user_guide/missing_data.html'
  if (/pivot|reshape/i.test(skill)) return 'user_guide/reshaping.html'
  if (/merge|concat|join|stack tables/i.test(skill)) return 'user_guide/merging.html'
  if (/loc|index|column|mask|select|sort|filter/i.test(skill)) return 'user_guide/indexing.html'
  return 'user_guide/10min.html'
}

export function skillDocumentation(skill: string, moduleId?: string) {
  const name = skill.trim()
  const numpyApi = name.match(/\b(?:np|numpy)\.([\w.]+)/)?.[1]
  if (numpyApi && numpyFunctions.has(numpyApi)) return numpy + 'reference/generated/numpy.' + numpyApi + '.html'
  if (moduleId === 'pandas' || /\b(?:pd|pandas)\.|\b(?:DataFrame|Series)\b/.test(name)) return pandas + pandasDocumentation(name)
  const arrayContext = moduleId && /^(?:numpy-basics|linear-algebra|stats-probability|ml-from-scratch|neural-nets|deep-learning-blocks|transformers|retrieval-rag)$/.test(moduleId)
  if (numpyApi || /\b(?:numpy|ndarray)\b/i.test(name) || moduleId === 'numpy-basics' || moduleId === 'linear-algebra' ||
      arrayContext && /\b(?:arrays?|broadcast\w*|matri[xc]\w*|axis|axes|vectorized|boolean mask|masked division|transpose|reshape|row-wise)\b|\s@\s|\.(?:shape|ndim|mean|sum|std|astype)\b/i.test(name)) {
    if (/index|slic|mask|axis|axes/i.test(name)) return numpy + 'user/basics.indexing.html'
    if (/broadcast|element.wise/i.test(name)) return numpy + 'user/basics.broadcasting.html'
    if (/matmul|linear algebra|matrix product|dot product|\s@\s/i.test(name)) return numpy + 'reference/routines.linalg.html'
    return numpy + 'reference/arrays.ndarray.html'
  }
  const library = name.match(libraryNames)
  if (library) return python + 'library/' + (library[1] || library[2]).toLowerCase() + '.html'
  if (/\b(?:Counter|deque|defaultdict|OrderedDict)\b/.test(name)) return python + 'library/collections.html'
  if (/\b(?:heap|heappop|heappush|heapify)\b/i.test(name)) return python + 'library/heapq.html'
  const builtin = name.match(builtins)?.[1]
  if (builtin && !/\bf-string/.test(name)) return python + builtinDocumentation(builtin)
  const method = name.match(textMethods)?.[1]
  if (method) return python + types + 'str.' + method
  const rule = rules.find(([pattern]) => pattern.test(name))
  if (rule) return python + rule[1]
  return python + 'search.html?q=' + encodeURIComponent(name)
}
