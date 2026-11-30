const BOOK_SLUGS = {
  창세기: 'genesis',
  출애굽기: 'exodus',
  레위기: 'leviticus',
  민수기: 'numbers',
  신명기: 'deuteronomy',
  여호수아: 'joshua',
  사사기: 'judges',
  룻기: 'ruth',
  사무엘상: '1-samuel',
  사무엘하: '2-samuel',
  열왕기상: '1-kings',
  열왕기하: '2-kings',
  역대상: '1-chronicles',
  역대하: '2-chronicles',
  에스라: 'ezra',
  느헤미야: 'nehemiah',
  에스더: 'esther',
  욥기: 'job',
  시편: 'psalms',
  잠언: 'proverbs',
  전도서: 'ecclesiastes',
  아가: 'song-of-songs',
  이사야: 'isaiah',
  예레미야: 'jeremiah',
  예레미야애가: 'lamentations',
  에스겔: 'ezekiel',
  다니엘: 'daniel',
  호세아: 'hosea',
  요엘: 'joel',
  아모스: 'amos',
  오바댜: 'obadiah',
  요나: 'jonah',
  미가: 'micah',
  나훔: 'nahum',
  하박국: 'habakkuk',
  스바냐: 'zephaniah',
  학개: 'haggai',
  스가랴: 'zechariah',
  말라기: 'malachi',
  마태복음: 'matthew',
  마가복음: 'mark',
  누가복음: 'luke',
  요한복음: 'john',
  사도행전: 'acts',
  로마서: 'romans',
  고린도전서: '1-corinthians',
  고린도후서: '2-corinthians',
  갈라디아서: 'galatians',
  에베소서: 'ephesians',
  빌립보서: 'philippians',
  골로새서: 'colossians',
  데살로니가전서: '1-thessalonians',
  데살로니가후서: '2-thessalonians',
  디모데전서: '1-timothy',
  디모데후서: '2-timothy',
  디도서: 'titus',
  빌레몬서: 'philemon',
  히브리서: 'hebrews',
  야고보서: 'james',
  베드로전서: '1-peter',
  베드로후서: '2-peter',
  요한일서: '1-john',
  요한이서: '2-john',
  요한삼서: '3-john',
  유다서: 'jude',
  요한계시록: 'revelation',
}

function decodeHtml(value) {
  return value
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
}

function stripTags(value) {
  return decodeHtml(value.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}


function getRangeParts(range) {
  const [book, startChapter, startVerse, endOrChapter, endVerseValue] = range
  const endChapter = endVerseValue === undefined ? startChapter : endOrChapter
  const endVerse = endVerseValue === undefined ? endOrChapter : endVerseValue
  return {
    book,
    endChapter: Number(endChapter),
    endVerse: Number(endVerse),
    startChapter: Number(startChapter),
    startVerse: Number(startVerse),
  }
}

function getVerseKey(chapter, verseNumber, startChapter, endChapter) {
  return startChapter === endChapter ? verseNumber : `${chapter}:${verseNumber}`
}

function expectedVerseCountFromRows(rows, parts) {
  return rows.filter((verse) => {
    if (verse.chapter < parts.startChapter || verse.chapter > parts.endChapter) {
      return false
    }

    if (verse.chapter === parts.startChapter && verse.number < parts.startVerse) {
      return false
    }

    if (verse.chapter === parts.endChapter && verse.number > parts.endVerse) {
      return false
    }

    return true
  }).length
}

function parseBibleVerses(html, range) {
  const bibleMatch = html.match(/<div class=["']bible["'][^>]*>([\s\S]*?)<\/div>\s*<div class=["']amen/)
  const bibleHtml = bibleMatch?.[1]

  if (!bibleHtml) {
    throw new Error('Could not find the Duranno Bible text section.')
  }

  const parts = getRangeParts(range)
  const rows = []
  const rowPattern = /<tr>\s*<th[^>]*>\s*(\d+)\s*<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/g
  let currentChapter = parts.startChapter
  let previousNumber = 0

  for (const match of bibleHtml.matchAll(rowPattern)) {
    const number = Number(match[1])

    if (number < previousNumber) {
      currentChapter += 1
    }

    previousNumber = number
    rows.push({
      chapter: currentChapter,
      number,
      text: stripTags(match[2]),
    })
  }

  const verses = rows
    .filter((verse) => {
      if (verse.chapter < parts.startChapter || verse.chapter > parts.endChapter) {
        return false
      }

      if (verse.chapter === parts.startChapter && verse.number < parts.startVerse) {
        return false
      }

      if (verse.chapter === parts.endChapter && verse.number > parts.endVerse) {
        return false
      }

      return true
    })
    .map((verse) => ({
      chapter: verse.chapter,
      number: getVerseKey(verse.chapter, verse.number, parts.startChapter, parts.endChapter),
      text: verse.text,
    }))

  const expected = expectedVerseCountFromRows(rows, parts)

  if (!expected || verses.length !== expected) {
    throw new Error(`Expected ${expected || 'non-empty'} Bible verses, parsed ${verses.length}.`)
  }

  return verses
}


function parseDatedBible(html, isoDate) {
  const actualDate = html.match(/var\s+qtDate\s*=\s*['"]([^'"]+)['"]/)?.[1]
  if (actualDate !== isoDate) throw new Error(`Requested ${isoDate}, source returned ${actualDate || 'no date'}.`)
  const reference = stripTags(html.match(/<h1[^>]*>\s*<span[^>]*>([\s\S]*?)<\/span>/)?.[1] || '')
  const match = reference.match(/^(.+?)\s+(\d+)\s*:\s*(\d+)\s*(?:[-~–]\s*(?:(\d+)\s*:\s*)?(\d+))?$/)
  if (!match || !BOOK_SLUGS[match[1].trim()]) throw new Error(`Invalid dated Bible reference: ${reference}`)
  const [, book, chapter, first, endChapter, last] = match
  const range = endChapter ? [book.trim(), +chapter, +first, +endChapter, +last] : [book.trim(), +chapter, +first, +(last || first)]
  const verses = parseBibleVerses(html, range), parts = getRangeParts(range)
  if (!verses.length || verses.some(verse => !verse.text) || (parts.startChapter === parts.endChapter && verses.length !== parts.endVerse-parts.startVerse+1) || verses[0].number !== getVerseKey(parts.startChapter, parts.startVerse, parts.startChapter, parts.endChapter) || verses.at(-1).number !== getVerseKey(parts.endChapter, parts.endVerse, parts.startChapter, parts.endChapter)) throw new Error(`Incomplete verses for ${isoDate}.`)
  return {range, verses}
}


export {BOOK_SLUGS,parseDatedBible,getRangeParts,getVerseKey,stripTags}
