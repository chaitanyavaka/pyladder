import guides from '../data/lessonGuides.json'

interface StudyGuide {
  title?: string
  explanation: string
  example: string
}

const lessonGuides: Readonly<Partial<Record<string, StudyGuide>>> = guides

const skillGuides: readonly [RegExp, StudyGuide][] = [
  [/special.case|edge cases? (?:first|such)/i, {
    title: "Check special cases first",
    explanation: "Some inputs need their own answer. Identify those cases before applying a rule meant for ordinary inputs.",
    example: "An order with zero boxes needs no delivery at all. Compare zero boxes with one box to check where the delivery rule changes.",
  }],
  [/boundary value|off.by.one|around the cutoff/i, {
    title: "Test around the cutoff",
    explanation: "When a rule changes at a value, try one input below it, one exactly on it, and one above it.",
    example: "For a ride with a minimum height of 120 cm, check 119, 120, and 121 cm. Only 119 should be rejected.",
  }],
  [/quadrant|coordinate plane/i, {
    explanation: "The signs of x and y tell you which side of each axis a point is on. A point on an axis has a zero coordinate.",
    example: "A pin three spaces right and two down from the center is in the lower-right area, with a positive x and a negative y.",
  }],
  [/sign of (?:a|the) number|absolute value/i, {
    explanation: "A sign tells which side of zero a number is on. Absolute value measures its distance from zero.",
    example: "A basement labeled −3 is three floors below ground. Its sign is negative and its distance from floor zero is three floors.",
  }],
  [/quotient|remainder|divmod/i, {
    explanation: "Division can give a number of complete groups and a leftover amount. Both depend on the group size.",
    example: "Place 19 pencils into cups that hold six. Three cups fill up and one pencil is left.",
  }],
  [/rounding (?:up|down)|floor|ceiling/i, {
    explanation: "Rounding down takes the lower whole number. Rounding up takes the higher whole number when a value is between integers.",
    example: "If a job needs 2.25 hours, setting aside 3 whole hours gives it enough time. Reporting completed whole hours gives 2.",
  }],
  [/zero denominator|division by zero/i, {
    explanation: "Dividing by zero has no ordinary numerical answer, so check when the denominator can be zero.",
    example: "Average distance per trip is undefined when no trips have happened. A report can record that the average is unavailable.",
  }],
  [/percent(?:age)?|percentages/i, {
    explanation: "A percentage is a fraction of a hundred. Identify what amount the percentage is being taken from.",
    example: "Twenty percent of a 30-minute meeting is six minutes.",
  }],
  [/arithmetic series|triangular numbers/i, {
    explanation: "A series adds several terms. When terms increase by the same amount, pairing early and late terms can make the sum easier to check.",
    example: "In 2 + 4 + 6 + 8, the outside pair and the inside pair each add to 10.",
  }],
  [/pythagor|hypotenuse/i, {
    explanation: "Perpendicular sides determine the length of a straight diagonal. Use squared lengths rather than adding the two sides directly.",
    example: "A rectangle with sides 5 and 12 has a diagonal of 13 because 5² plus 12² equals 13².",
  }],
  [/logarithm|log base|base.2 log/i, {
    explanation: "A logarithm asks which exponent gives a number for a chosen base.",
    example: "Because 2 to the power of five is 32, the base-two logarithm of 32 is five.",
  }],
  [/log.next|big.o|growth rate|asymptotic/i, {
    explanation: "Look at how the work changes with input size. A fixed amount of startup work matters less as the input grows.",
    example: "Checking 20 names once takes about twice as many checks as checking 10 names once.",
  }],
  [/short.circuit|truthiness|boolean or|boolean and/i, {
    explanation: "Boolean expressions combine yes-or-no decisions. A later check may be unnecessary once the outcome is settled.",
    example: "If a ticket is expired and opening a gate requires a current ticket, there is no need to check the ticket’s seat number.",
  }],
  [/default arguments?|mutable defaults?/i, {
    explanation: "A default is used when the caller leaves a value out. Be careful if that value can be changed and reused.",
    example: "Two new shopping lists should each have their own items. Adding tea to one list should not add tea to the other.",
  }],
  [/stable sort|stable ordering|ties.*order/i, {
    explanation: "A stable order keeps tied items in the same relative order they had before sorting.",
    example: "If Ana arrived before Jo and both have priority 2, a stable priority sort still puts Ana before Jo.",
  }],
  [/distinct|duplicate/i, {
    explanation: "Distinguish a unique value from separate occurrences of that value.",
    example: "In the labels east, west, east, there are two distinct names but three label positions.",
  }],
  [/index.*zero.based|zero.based|stop index.*excluded|exclusive stop/i, {
    explanation: "Write down which position is first and whether the stopping boundary is included.",
    example: "The first entry in a zero-based list is at position 0. A range starting at 0 and stopping before 3 visits positions 0, 1, and 2.",
  }],
  [/greatest common divisor|euclid|\bgcd\b/i, {
    explanation: "A common divisor divides both quantities with no remainder. The greatest one gives the largest equal-size unit they can share.",
    example: "Lengths 18 and 24 can both split into pieces of length six. Neither can share a longer piece that divides both lengths evenly.",
  }],
  [/prime factor|prime numbers|primality/i, {
    explanation: "A prime number has exactly two positive divisors. Prime factors break a number into prime building blocks.",
    example: "The number 35 breaks into the prime factors 5 and 7.",
  }],
  [/prefix sum|prefix total|cumulative (?:sum|total)/i, {
    explanation: "A cumulative total records how much has been seen up to a boundary. Comparing two boundaries isolates the amount between them.",
    example: "If a meter reads 40 at breakfast and 52 at lunch, the amount used between the readings was 12.",
  }],
  [/memoiz|caching results|overlapping subproblems/i, {
    explanation: "When the same smaller question comes up again, keeping its answer can save repeated work.",
    example: "Two train plans might both need the fare for the last station pair. If that fare is unchanged, look it up once and reuse it.",
  }],
  [/base case|empty sequence as a base/i, {
    explanation: "A base case can be answered immediately. It should stop the process when no smaller problem is needed.",
    example: "Adding the prices of an empty basket gives zero. There is no need to look for a first price.",
  }],
  [/contiguous|subsequence/i, {
    explanation: "A contiguous selection uses neighboring positions. A subsequence may skip items while preserving their order.",
    example: "From oak, pine, elm, fir, the pair oak and elm keeps its order but is not contiguous.",
  }],
  [/same dimension|compatible dimensions|shape rule/i, {
    explanation: "Write down what the dimensions mean before combining values. Matching counts only help when they describe the same kind of item.",
    example: "A row of two prices can be paired with a row of two quantities only if both rows list the product types in the same order.",
  }],
  [/\bnorms?\b|unit vectors?/i, {
    explanation: "A norm tells how large a vector is. A unit vector has length one while pointing in the same direction.",
    example: "The motion (6, 0) has length six. Its unit direction is (1, 0), pointing along the positive horizontal axis.",
  }],
  [/dot product/i, {
    explanation: "A dot product pairs matching components, multiplies each pair, then adds those products.",
    example: "Two boxes of tea at 4 each and one jar of jam at 3 give a combined cost of 2×4 + 1×3 = 11.",
  }],
  [/cosine similarity/i, {
    explanation: "Cosine similarity compares direction. Scaling a nonzero vector by a positive constant keeps its direction.",
    example: "Walking two blocks east or five blocks east is the same direction. Walking two blocks west points the opposite way.",
  }],
  [/standard deviation|variance|spread/i, {
    explanation: "Spread describes how far values are from a typical value. Two groups can share an average while having different spreads.",
    example: "Readings 9 and 11 are closer to their average than readings 2 and 18. Both groups have an average of 10.",
  }],
  [/z.score|standardiz/i, {
    explanation: "A z-score measures how many standard deviations a value is above or below its mean.",
    example: "With a mean score of 50 and a standard deviation of 5, a score of 45 is one standard deviation below the mean.",
  }],
  [/conditional probability|bayes/i, {
    explanation: "A condition narrows the group you count. The denominator is the size of that group.",
    example: "Of six books, four have green covers. If two of those green books are dictionaries, the chance among green books is two out of four.",
  }],
  [/cross.entropy|log loss/i, {
    explanation: "This loss measures how much probability a model gave to the answer that actually occurred. Less probability on that answer usually means a larger loss.",
    example: "If the true outcome is rain, a forecast that gives rain 80% is penalized less than one that gives rain 20%.",
  }],
  [/precision|recall|false positives?|false negatives?/i, {
    explanation: "Ask which group forms the denominator. One score can focus on flagged items while another focuses on actual positives.",
    example: "A filter flags five messages, only three of which are spam. If there were six spam messages altogether, precision uses 3 out of 5 and recall uses 3 out of 6.",
  }],
  [/gradient|slope/i, {
    explanation: "A slope describes how the result shifts when an input changes a little. Its sign gives the direction of change.",
    example: "Near a setting of 4, raising the setting makes the water flow increase. The local slope there is positive.",
  }],
  [/missing values?|imputation/i, {
    explanation: "A missing reading means there is no observation. Do not silently count it as zero unless that is the stated rule.",
    example: "If a gauge recorded 0 mm Monday and was offline Tuesday, only Monday is a measured zero.",
  }],
  [/softmax|logits/i, {
    explanation: "Raw scores express relative preference. A probability distribution puts the preference on a zero-to-one scale.",
    example: "A model can rank red above blue with scores 4 and 1. A probability pair for the same ranking might be 0.8 and 0.2.",
  }],
  [/padding mask|causal mask|masked position/i, {
    explanation: "A mask tells an operation which positions it may use. Decide whether positions are hidden due to padding or due to ordering.",
    example: "On a four-slot form with only two filled entries, the last two slots should contribute no information.",
  }],
  [/rectangle area|area of a rectangle|area = height/i, {
    explanation: "Area measures the space inside a flat shape in square units.",
    example: "A rug made of three rows of two square tiles covers six square tiles.",
  }],
  [/\bperimeter\b|circumference/i, {
    explanation: "Perimeter is distance around an edge. The perimeter of a circle is called its circumference.",
    example: "Walking once around a square garden with sides of 7 m covers 28 m.",
  }],
  [/\bradius\b|circle area/i, {
    explanation: "A radius reaches from a circle's center to its edge. Increasing a radius changes both the distance around the circle and the area inside it.",
    example: "A hoop 14 cm wide has a radius of 7 cm. A hoop twice as wide has more than twice the area.",
  }],
  [/place value|place values|last digit|tens digit|hundreds digit|positional number|digit manipulation/i, {
    explanation: "The position of a digit determines its contribution. A leading zero and a trailing zero have different effects.",
    example: "In 407, the 4 means four hundreds, the 0 means zero tens, and the 7 means seven ones.",
  }],
  [/\bmean\b|weighted average/i, {
    explanation: "A mean is an equal share of a total. In a weighted mean, larger weights give some values more influence.",
    example: "Dividing 18 stickers equally among 3 friends gives a mean of 6. If two measurements have different weights, the weighted mean sits nearer the heavier one.",
  }],
  [/\bmedian\b|quartile|interquartile|IQR/i, {
    explanation: "The median marks the middle of the sorted values. Quartiles describe the positions around the quarter and three-quarter marks.",
    example: "The middle of 3, 5, 7, 9, 12 is 7. The largest value could increase without changing that middle value.",
  }],
  [/\bmode\b/i, {
    explanation: "The mode is the value that appears most often. Two values can tie for most frequent.",
    example: "In a poll with Tea, Tea, Juice, and Water, Tea is the mode.",
  }],
  [/factorial|0!|n!/i, {
    explanation: "A factorial multiplies the positive whole numbers up to a given count. The empty product is one.",
    example: "There are three choices for the first photo on a wall, two for the second, and one for the third when arranging three different photos.",
  }],
  [/permutation|combinations|ways to choose|make .* pairs/i, {
    explanation: "Order matters in a permutation, while a combination only records who or what was selected.",
    example: "Choosing two names for a team is the same pair whichever name you read first. Choosing a captain and a deputy gives different roles.",
  }],
  [/triangle inequality|lengths must be positive/i, {
    explanation: "A triangle must close. If the two shorter sides together cannot reach past the longest side, the outline stays flat or open.",
    example: "Sticks of 1 cm, 2 cm, and 5 cm cannot meet at all three corners.",
  }],
  [/\bdivisib|\beven\b|\bevenness\b|\bmultiple of\b|even\/odd/i, {
    explanation: "A divisor fits into a whole number with nothing left. Even numbers can be divided into two equal whole groups.",
    example: "Twelve chairs can go into three rows of four. Thirteen chairs leave one extra if each row must have four.",
  }],
  [/\btranspose\b/i, {
    explanation: "Transposing a table turns each row into a column. A value keeps its identity as its two coordinates are exchanged.",
    example: "A table with one row for each day and one column for each city becomes a table with one row for each city.",
  }],
  [/\bfibonacci\b|\brecurrence\b/i, {
    explanation: "A recurrence defines a new value using earlier ones. It needs starting values small enough to work out directly.",
    example: "If you start with 2 and 3 and add the last two numbers each time, the next values are 5 and 8.",
  }],
  [/euclidean|distance formula|squared distance/i, {
    explanation: "Euclidean distance measures the straight-line gap. Squaring non-negative distances preserves their order.",
    example: "A café 6 blocks straight east is closer than one 8 blocks straight east. Their squared distances, 36 and 64, have the same order.",
  }],
  [/\binvariant\b/i, {
    explanation: "An invariant is a fact that stays true at a chosen point each time an operation repeats.",
    example: "While checking books one at a time, a pile labeled checked always contains exactly the books already examined.",
  }],
  [/\bmonotonic\b|monotonic feasibility/i, {
    explanation: "A monotonic value keeps moving in one direction. For a yes-or-no test, passing can stay true after crossing a threshold.",
    example: "If a parcel fits through a 40 cm wide opening, any wider opening of the same height also works.",
  }],
  [/\bsliding window\b|fixed.length windows|window length/i, {
    explanation: "A window is a consecutive section of a sequence. When it moves, some items stay and others enter or leave.",
    example: "The three-day stretch Monday through Wednesday shares Tuesday and Wednesday with the next three-day stretch.",
  }],
  [/\bamortized\b/i, {
    explanation: "Amortized cost spreads expensive steps across a sequence of operations.",
    example: "A café makes a new pot every eight servings. Most cups are quick to pour, and the average cost includes the occasional refill.",
  }],
  [/\bparity\b/i, {
    explanation: "Parity tells whether a whole number can be split into two equal whole groups.",
    example: "Eight guests can form four pairs. Nine guests leave one person without a partner.",
  }],
  [/\bconnected component\b|\breachability\b/i, {
    explanation: "A connected component collects points linked by paths. Two points can be connected through intermediate points.",
    example: "If a footpath links Elm to Oak and another links Oak to Ash, someone can walk from Elm to Ash.",
  }],
  [/\bacyclic\b|cycle detection|directed cycle/i, {
    explanation: "A cycle returns to where it started. In a directed network, each step has to follow its arrow.",
    example: "A one-way path from the plaza to the library and back to the plaza forms a cycle.",
  }],
  [/\bouter product\b/i, {
    explanation: "An outer product pairs each entry of one vector with each entry of another. Each pair produces one cell.",
    example: "Two base prices and three exchange rates create six price-and-rate products in a table with two rows and three columns.",
  }],
  [/\bmatrix multiply\b|\bmatrix multiplication\b|\bmatrix products?\b/i, {
    explanation: "Matrix multiplication combines a row of the first table with a column of the second. Their shared dimension gives the number of pairs to combine.",
    example: "A table of ingredient amounts per recipe can combine with a table of ingredient prices per shop to give recipe costs per shop.",
  }],
  [/\bprojection\b|parallel and perpendicular/i, {
    explanation: "A projection keeps the part pointing along a chosen line. The leftover part is perpendicular to that line.",
    example: "A shadow on level ground shows horizontal displacement, while the height above the ground is separate.",
  }],
  [/\blinear interpolat|\blinear rescal|mapping an interval/i, {
    explanation: "Linear interpolation keeps relative position between two endpoints. Small changes to the input give proportional changes to the result.",
    example: "Halfway between temperatures of 12 and 20 degrees is 16 degrees.",
  }],
  [/\bprobability\b|sample space/i, {
    explanation: "Probability measures how likely an outcome is. When outcomes are equally likely, compare the number that qualify with the number possible.",
    example: "A fair spinner with eight equal sections, two of them green, has a one-in-four chance of landing on green.",
  }],
  [/\bharmonic mean\b/i, {
    explanation: "The harmonic mean is useful for averaging rates measured over equal amounts of work or distance.",
    example: "For a cyclist who goes the same distance uphill and downhill, the slow uphill trip takes more of the total time.",
  }],
  [/\bmean squared error\b|\bsquared error\b|\bsum of squares\b/i, {
    explanation: "Squaring an error makes it non-negative and gives large misses more influence.",
    example: "Predictions off by 1 and 3 have squared errors of 1 and 9, so the larger miss dominates their total.",
  }],
  [/\bsigmoid\b|σ\(/i, {
    explanation: "A sigmoid smoothly maps real-valued scores between zero and one. Near the center, a change in the score matters more than it does at the extremes.",
    example: "A neutral score maps to one half. A very large positive score maps close to one.",
  }],
  [/\bentropy\b/i, {
    explanation: "Entropy summarizes uncertainty in a distribution. More evenly balanced outcomes have more uncertainty.",
    example: "A fair coin toss is more uncertain than a coin that lands heads 99 times out of 100.",
  }],
  [/\breciprocal\b/i, {
    explanation: "The reciprocal of a nonzero number is one divided by it. Bigger positive ranks have smaller reciprocals.",
    example: "First place has a reciprocal rank of 1. Fourth place has a reciprocal rank of one quarter.",
  }],
  [/\bterm frequency\b|\bdocument frequency\b/i, {
    explanation: "Term frequency is the count of a word within one document. Document frequency counts how many documents contain the word at least once.",
    example: "If park occurs four times in one note and nowhere in the rest, it has term frequency four in that note and document frequency one.",
  }],
]

export function studyGuide(skill: string, lessonId: string): StudyGuide | undefined {
  const match = skillGuides.find(([pattern]) => pattern.test(skill))
  if (match) return match[1]

  const lesson = lessonGuides[lessonId]
  return lesson && { title: 'From this lesson', ...lesson }
}
