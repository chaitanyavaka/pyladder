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
  [/\b(?:Split a command into fields|split (?:a line|words) on whitespace)\b/i, types + 'str.split'],
  [/\b(?:Join lines|Collect transformed pieces|join pieces)\b/i, types + 'str.join'],
  [/\b(?:filter candidate pairs|filter steps|filter candidates|separate transforming from filtering|keep repeated values at different positions)\b/i, dataStructures + 'list-comprehensions'],
  [/\b(?:two accumulators|two counters|running counters|updating an accumulated value|track a current and a best value|carry the most recent value)\b/i, statements + 'assignment-statements'],
  [/\b(?:lower and upper boundaries|check a cutoff|ranked results by a cutoff)\b/i, expressions + 'comparisons'],
  [/\b(?:choose among three outcomes|candidate pairs|for each choice)\b/i, controlFlow + 'if-statements'],
  [/^for i \.\.\.: for j|stop a loop at a boundary|loop k - 1|visit positions at a fixed step/i, controlFlow + 'for-statements'],
  [/\b(?:pair projects|pairing scores|pairing points)\b/i, 'library/functions.html#zip'],
  [/\b(?:one-based positions|number items in a ranking|keep the position of the smallest candidate)\b/i, 'library/functions.html#enumerate'],
  [/\blook up relevance grades with a default\b/i, types + 'dict.get'],
  [/\b(?:exact type checks for python integers|exact type checks)\b/i, 'library/functions.html#type'],
  [/\b(?:overriding a method|override a method|superclass)\b/i, 'tutorial/classes.html#inheritance'],
  [/\b(?:objects as arguments|methods with parameters|obj\.method|collections in an instance)\b/i, 'tutorial/classes.html#method-objects'],
  [/\bleading underscore\b/i, 'tutorial/classes.html#private-variables'],
  [/\bimport module as alias\b/i, statements + 'the-import-statement'],
  [/\b(?:finding repeated matches|scan all matches)\b/i, 'library/re.html#re.finditer'],
  [/\b(?:replacement callback|regular expression replacement)\b/i, 'library/re.html#re.sub'],
  [/\b(?:placeholder name separately|capture a group)\b/i, 'library/re.html#regular-expression-syntax'],
  [/\b(?:division by zero|without dividing by zero)\b/i, 'library/exceptions.html#ZeroDivisionError'],
  [/\b(?:remaining items|unconsumed suffix|replace a single character using slices)\b/i, expressions + 'slicings'],
  [/\b(?:difference|symmetric difference)\b/i, types + 'set.difference'],
  [/\b(?:stack of|queue of)\b.*\bpairs?\b|\bstack of \(/i, dataStructures + 'using-lists-as-stacks'],
  [/\b(?:read start and end values|move array values with swaps)\b/i, statements + 'assignment-statements'],
  [/\b(?:index of|looking up.+by its index|two indices)\b/i, expressions + 'subscriptions'],
  [/\b(?:returning a boolean)\b/i, statements + 'the-return-statement'],
  [/^"1\+" \+ rest$|^" " \* k|repeat a value when constructing output/i, types + 'common-sequence-operations'],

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
const members: Record<string, Set<string>> = {
  collections: new Set(['Counter', 'defaultdict', 'deque', 'OrderedDict', 'namedtuple']),
  heapq: new Set(['heapify', 'heappush', 'heappop', 'heappushpop', 'heapreplace', 'nlargest', 'nsmallest']),
  bisect: new Set(['bisect_left', 'bisect_right', 'insort']),
  functools: new Set(['cache', 'lru_cache', 'partial', 'reduce', 'wraps', 'cmp_to_key']),
  itertools: new Set(['product', 'accumulate', 'combinations', 'permutations', 'chain', 'islice']),
  json: new Set(['dump', 'dumps', 'load', 'loads', 'JSONDecodeError']),
  math: new Set(['sqrt', 'ceil', 'floor', 'gcd', 'isclose', 'pi', 'log', 'exp', 'hypot']),
  statistics: new Set(['mean', 'median', 'mode', 'pstdev']),
  contextlib: new Set(['contextmanager', 'suppress']),
  tempfile: new Set(['mkdtemp', 'TemporaryDirectory']),
  datetime: new Set(['date', 'datetime', 'timedelta']),
  string: new Set(['ascii_lowercase', 'punctuation']),
  re: new Set(['search', 'match', 'fullmatch', 'findall', 'finditer', 'sub', 'split', 'compile']),
}
const textMethods = /\.(split|rsplit|splitlines|join|strip|lstrip|rstrip|lower|upper|casefold|title|capitalize|replace|startswith|endswith|find|rfind|maketrans|translate|isalnum|isalpha|isdigit|isspace|isupper|islower|zfill|rjust|ljust|center|count)\s*\(/g

function pandasDocumentation(skill: string) {
  const api = skill.match(/\b(?:df|pd|series|DataFrame|Series)\.(\w+)|\.(loc|iloc|isna|dropna|fillna|ffill|drop_duplicates|sort_values|value_counts|groupby|merge|pivot_table|set_index|astype|isin|to_dict)\b/i)
  const name = api?.[1] || api?.[2]
  if (name && /^(?:concat|merge|pivot_table)$/.test(name) && /\bpd\./.test(skill)) return 'reference/api/pandas.' + name + '.html'
  if (name && /^(?:loc|iloc|isna|dropna|fillna|ffill|drop_duplicates|sort_values|value_counts|groupby|merge|pivot_table|set_index|astype|isin|to_dict)$/.test(name)) {
    const owner = /(?:\bseries|\.str\.)/i.test(skill) ? 'Series' : 'DataFrame'
    return 'reference/api/pandas.' + owner + '.' + name + '.html'
  }
  if (/idxmax/i.test(skill)) return 'reference/api/pandas.Series.idxmax.html'
  if (/sort(?:_values| rows| by)/i.test(skill)) return 'reference/api/pandas.DataFrame.sort_values.html'
  if (/case.insensitive literal|str\.contains/i.test(skill)) return 'reference/api/pandas.Series.str.contains.html'
  if (/multiple summary statistics|group(?:by| rows by)|grouping|group totals|aggregate|value.counts/i.test(skill)) return 'user_guide/groupby.html'
  if (/repeated keys|duplicates/i.test(skill)) return 'reference/api/pandas.DataFrame.drop_duplicates.html'
  if (/fillna|dropna|ffill|isna|missing/i.test(skill)) return 'user_guide/missing_data.html'
  if (/pivot|reshape/i.test(skill)) return 'user_guide/reshaping.html'
  if (/merge|concat|join|stack tables/i.test(skill)) return 'user_guide/merging.html'
  if (/loc|index|column|mask|select|sort|filter/i.test(skill)) return 'user_guide/indexing.html'
  if (/create|construct|table records/i.test(skill)) return 'reference/api/pandas.DataFrame.html'
  return 'user_guide/10min.html'
}

export function skillDocumentation(skill: string, moduleId?: string) {
  const name = skill.trim()
  const numpyApi = name.match(/\b(?:np|numpy)\.([\w.]+)/)?.[1]
  if (numpyApi && numpyFunctions.has(numpyApi)) {
    return numpy + 'reference/generated/numpy.' + (numpyApi === 'abs' ? 'absolute' : numpyApi) + '.html'
  }
  if (moduleId === 'stats-probability') {
    if (/percentiles/i.test(name)) return numpy + 'reference/generated/numpy.percentile.html'
    if (/x\.(?:max|min)\(/i.test(name)) return numpy + 'reference/routines.statistics.html#order-statistics'
  }
  if (moduleId === 'pandas' || /\b(?:pd|pandas)\.|\b(?:DataFrame|Series)\b/.test(name)) return pandas + pandasDocumentation(name)
  const arrayContext = moduleId && /^(?:numpy-basics|linear-algebra|stats-probability|ml-from-scratch|neural-nets|deep-learning-blocks|transformers|retrieval-rag)$/.test(moduleId)
  if (numpyApi || /\b(?:numpy|ndarray)\b/i.test(name) || moduleId === 'numpy-basics' || moduleId === 'linear-algebra' ||
      arrayContext && /\b(?:arrays?|broadcast\w*|matri[xc]\w*|axis|axes|vectorized|boolean mask|masked division|transpose|reshape|row-wise)\b|\s@\s|\.(?:shape|ndim|mean|sum|std|astype)\b/i.test(name)) {
    const attr = name.match(/\.(shape|ndim|size|dtype|T)\b/)?.[1]
    const method = name.match(/\.(mean|std|sum|min|max|astype|reshape|transpose|ravel|tolist|argmax|argmin|cumsum|clip|sort)\s*\(/)?.[1]
    if (method) return numpy + 'reference/generated/numpy.ndarray.' + method + '.html'
    if (/mask|boolean/i.test(name)) return numpy + 'user/basics.indexing.html#boolean-array-indexing'
    if (/index|slic|\[[^\]]*:/i.test(name)) return numpy + 'user/basics.indexing.html#basic-indexing'
    if (/reorder.*axes|transpose/i.test(name)) return numpy + 'reference/generated/numpy.transpose.html'
    if (/diagonal/i.test(name)) return numpy + 'reference/generated/numpy.diagonal.html'
    if (attr) return numpy + 'reference/generated/numpy.ndarray.' + attr + '.html'
    if (/axis|axes/i.test(name)) return numpy + 'reference/arrays.ndarray.html'
    if (/broadcast|element.wise/i.test(name)) return numpy + 'user/basics.broadcasting.html'
    if (/matmul|linear algebra|matrix product|dot product|\s@\s/i.test(name)) return numpy + 'reference/routines.linalg.html'
    return numpy + 'reference/arrays.ndarray.html'
  }
  if (/use a stack|appending a sentinel|stack of \(/i.test(name)) return python + dataStructures + 'using-lists-as-stacks'
  if (/queue of \(|queue currently available|priority queue/i.test(name)) {
    return python + (/priority/i.test(name) ? 'library/heapq.html#basic-examples' : 'library/collections.html#collections.deque')
  }
  if (/\bheapq\b|\bmin-heaps?\b/i.test(name) && !/\b(?:heapify|heappush|heappop|heappushpop|heapreplace|nlargest|nsmallest)\b/.test(name)) {
    return python + 'library/heapq.html#basic-examples'
  }
  if (/\bregular expressions\b/i.test(name) && /\bsplit/i.test(name)) return python + 'library/re.html#re.split'
  if (/\bset (?:for fast|operations)\b|\ba set of visited\b/i.test(name)) return python + types + 'set-types-set-frozenset'
  if (/\b(?:link|tail reference|head node|slow\.next)\b/i.test(name) && moduleId === 'linked-list') return python + 'tutorial/classes.html#instance-objects'
  if (/\b(?:choose among tied candidates|read neighbors in ranked order)\b/i.test(name)) return python + 'howto/sorting.html#sort-stability-and-complex-sorts'
  if (/\b(?:frequency table|count labels)\b/i.test(name) && moduleId !== 'trie-prefix-frequency') return python + 'library/collections.html#collections.Counter'
  if (/\b(?:read neighboring cells|initialize a boolean table|build and index a two-dimensional table)\b/i.test(name)) return python + dataStructures + 'nested-list-comprehensions'
  if (/\binteger multiplication\b/i.test(name)) return python + expressions + 'binary-arithmetic-operations'
  if (/\b(?:select cluster members with masks|replace masked scores|mask = p > 0)\b/i.test(name)) return numpy + 'user/basics.indexing.html#boolean-array-indexing'
  if (/\b(?:transposing model predictions|recombine head features)\b/i.test(name)) return numpy + 'reference/generated/numpy.transpose.html'
  if (/\b(?:multiply queries and keys in batches)\b/i.test(name)) return numpy + 'reference/generated/numpy.matmul.html'
  if (/\b(?:upper-triangular selection)\b/i.test(name)) return numpy + 'reference/generated/numpy.triu.html'
  if (/\b(?:cumulative sums and Boolean masks)\b/i.test(name)) return numpy + 'reference/generated/numpy.cumsum.html'
  if (/\b(?:compute means and variances|reduce across features)\b/i.test(name)) return numpy + 'reference/routines.statistics.html#averages-and-variances'
  if (/\b(?:add a constant feature column)\b/i.test(name)) return numpy + 'reference/generated/numpy.column_stack.html'
  if (/\b(?:class(?:es)? of characters|character classes with string methods)\b/i.test(name)) return python + types + 'string-methods'
  if (/\b(?:dict|dictionary|set) comprehensions?\b/i.test(name) || /\*\*kwargs\b/.test(name)) {
    if (/\*\*kwargs\b/.test(name)) return python + controlFlow + 'keyword-arguments'
    return python + expressions + (/\bset comprehension/i.test(name) ? 'set-displays' : 'dictionary-displays')
  }
  if (/\b(?:list comprehension|filter.*in a comprehension)\b/i.test(name)) return python + dataStructures + 'list-comprehensions'
  if (/^[\w.]+ if .+ else .+$|\binline if\b/i.test(name)) return python + expressions + 'conditional-expressions'
  if (/^[^.]+\[[^\]]+\], .+ = /i.test(name)) return python + statements + 'assignment-statements'
  if (/\bsets? of visited\b/i.test(name)) return python + types + 'set-types-set-frozenset'
  if (/\b(?:build a number one place|count changes|updating a stored count)\b/i.test(name)) return python + statements + 'augmented-assignment-statements'
  if (/\bc1 \+ c2, c1 - c2\b/.test(name)) return python + 'library/collections.html#collections.Counter'
  if (/\bmatch a command name to a callable\b/i.test(name)) return python + types + 'mapping-types-dict'
  if (/\bvisit adjacent token pairs\b/i.test(name)) return python + 'library/itertools.html#itertools.pairwise'
  if (/\bf-string format\b/i.test(name)) return python + 'library/string.html#format-specification-mini-language'
  if (/\b(?:date\.)?fromisoformat\b/i.test(name)) return python + 'library/datetime.html#datetime.date.fromisoformat'
  if (/\bstrftime\b/i.test(name)) return python + 'library/datetime.html#strftime-and-strptime-behavior'
  if (/\b(?:case|normalize) the first character\b/i.test(name)) return python + types + 'str.lower'
  const qualified = name.match(/\b([a-z]+)\.([a-zA-Z_]\w*)\b/)
  if (qualified && members[qualified[1]]?.has(qualified[2])) {
    return python + 'library/' + qualified[1] + '.html#' + qualified[0]
  }
  const heapMethod = name.match(/\b(heapify|heappushpop|heappush|heappop|heapreplace|nlargest|nsmallest)\b/)
  if (heapMethod) return python + 'library/heapq.html#heapq.' + heapMethod[1]
  const mappingMethod = name.match(/\b(?:dict|mapping)\.(get|setdefault|items|keys|values|update|pop)\b/)
  if (mappingMethod) return python + types + 'dict.' + mappingMethod[1]
  const library = name.match(libraryNames)
  if (library) return python + 'library/' + (library[1] || library[2]).toLowerCase() + '.html'
  if (/\b(?:Counter|deque|defaultdict|OrderedDict)\b/.test(name)) return python + 'library/collections.html'
  if (/\b(?:heap|heappop|heappush|heapify)\b/i.test(name)) return python + 'library/heapq.html'
  const builtin = name.match(builtins)?.[1]
  if (builtin && !/\bf-string/.test(name)) return python + builtinDocumentation(builtin)
  const methods = [...name.matchAll(textMethods)].map((match) => match[1])
  if (methods.length > 1) return python + types + 'string-methods'
  const [method] = methods
  if (method && !(method === 'count' && /\blist\b/.test(name))) return python + types + 'str.' + method
  const rule = rules.find(([pattern]) => pattern.test(name))
  if (rule) return python + rule[1]
  return undefined
}
