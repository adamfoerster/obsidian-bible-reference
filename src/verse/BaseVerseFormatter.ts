import { BibleReferencePluginSettings } from '../data/constants'
import { BibleVerseReferenceLinkPosition } from '../data/BibleVerseReferenceLinkPosition'
import { BibleVerseNumberFormat } from '../data/BibleVerseNumberFormat'
import { VerseReference } from '../utils/splitBibleReference'
import { BibleVerseFormat } from '../data/BibleVerseFormat'
import { IVerse } from '../interfaces/IVerse'
import { getBLBLink } from '../utils/referenceBLBAltLinking'

export abstract class BaseVerseFormatter {
  protected settings: BibleReferencePluginSettings
  protected verseReference: VerseReference

  protected verses?: IVerse[] = []

  protected constructor(
    settings: BibleReferencePluginSettings,
    verseReference: VerseReference,
    verseTexts?: string[]
  ) {
    this.settings = settings
    this.verseReference = verseReference
    const { bookName, chapterNumber, verseNumber, verseNumberEnd } =
      this.verseReference
    if (verseNumberEnd && verseNumberEnd - verseNumber !== verseTexts?.length) {
      console.error('Verse text length does not match verse numbers')
    }
    this.verses = verseTexts?.map((verse, index) => {
      return {
        book_name: bookName,
        chapter: chapterNumber,
        verse: verseNumber + index,
        text: verse,
      }
    })
  }

  /**
   * To get the content of the bible verses
   */
  public get allFormattedContent(): string {
    if (!this.verses?.length) {
      console.error('No verses found')
    }
    return [this.head, this.bodyContent, this.bottom].join('\n')
  }

  public get bodyContent(): string {
    if (!this.verses?.length) {
      return ''
    }
    let text = ''
    if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
      text = '> '
    } else {
      text = ''
    }
    this.verses.forEach((verse, index) => {
      let singleVerseText = verse.text.trim()
      if (
        index === this.verses!.length - 1 &&
        singleVerseText.endsWith('<br/>')
      ) {
        // Remove the last <br/> tag that appears in LSB verses.
        singleVerseText = singleVerseText.slice(0, -5)
      }
      const verseNumberFormatted = this.formatVerseNumber(verse.verse)
      if (this.settings?.verseFormatting === BibleVerseFormat.Paragraph) {
        text +=
          ' ' + verseNumberFormatted + singleVerseText.replaceAll('\n', ' ')
      } else {
        text +=
          '> ' +
          verseNumberFormatted +
          singleVerseText.replace(/\r\n|\n|\r/g, ' ') +
          '\n'
        // Remove extraneous line breaks in KJV verses.
      }
    })
    console.debug('text', text)
    return text.trim()
  }

  protected get head(): string {
    let head = `> `

    if (this.settings.displayBibleIconPrefixAtHeader) {
      head += '[!bible]'

      if (this.settings?.collapsibleVerses) {
        if (this.settings.collapsedByDefault) {
          head += '-'
        } else {
          head += '+'
        }
      }
    }

    if (
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.Header ||
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.AllAbove
    ) {
      // Conditional BLB link
      if (this.settings.versionCodeBLB && this.settings.enableHyperlinking) {
        head += getBLBLink(this.settings, this.verseReference)
      } else {
        head += this.getVerseReferenceLink()
      }
    }
    return head
  }

  protected get bottom(): string {
    let bottom = ''
    if (
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.Bottom ||
      this.settings.referenceLinkPosition ===
        BibleVerseReferenceLinkPosition.AllAbove
    ) {
      bottom += `> \n `
      // Conditional BLB link
      if (this.settings.versionCodeBLB && this.settings.enableHyperlinking) {
        bottom += getBLBLink(this.settings, this.verseReference)
      } else {
        bottom += this.getVerseReferenceLink()
      }
    }
    return bottom
  }

  protected abstract getVerseReferenceLink(): string

  protected getVerseLink(verseNumber: number): string {
    const { bookName, chapterNumber } = this.verseReference
    const verseNumberLinkFormat = this.settings.internalLinkingFormat || 'None'
    if (verseNumberLinkFormat === 'None') return ''
    const verseNumStr = verseNumber.toString()
    const localBiblePath = `80. Bíblia/`
    const abreviadoLivro = this.abreviaLivro(this.normalizeBookName(bookName))
    switch (verseNumberLinkFormat) {
      case '[[Book Chapter#^Verse|Verse]]':
        return `[[${bookName} ${chapterNumber}#^${verseNumStr}|${verseNumStr}]]`
      case '[[Book Chapter#Verse|Verse]]':
        return (
          `[[${localBiblePath}${this.getLocalBookName(bookName)}/` +
          `${abreviadoLivro} ${this.capZeroPadded(abreviadoLivro, chapterNumber)}#${verseNumStr}|${verseNumStr}]]`
        )
      case '[[Book Chapter.Verse|Verse]]':
        return `[[${bookName} ${chapterNumber}.${verseNumStr}|${verseNumStr}]]`
      default:
        return ''
    }
  }

  protected getLocalBookName(bookName: string): string {
    switch (bookName.trim()) {
      // Pentateuco
      case 'Gênesis':
        return '01 Gênesis'
      case 'Êxodo':
        return '02 Êxodo'
      case 'Levítico':
        return '03 Levítico'
      case 'Números':
        return '04 Números'
      case 'Deuteronômio':
        return '05 Deuteronômio'

      // Históricos
      case 'Josué':
        return '06 Josué'
      case 'Juízes':
        return '07 Juízes'
      case 'Rute':
        return '08 Rute'
      case '1 Samuel':
        return '09 1 Samuel'
      case '2 Samuel':
        return '10 2 Samuel'
      case '1 Reis':
        return '11 1 Reis'
      case '2 Reis':
        return '12 2 Reis'
      case '1 Crônicas':
        return '13 1 Crônicas'
      case '2 Crônicas':
        return '14 2 Crônicas'
      case 'Esdras':
        return '15 Esdras'
      case 'Neemias':
        return '16 Neemias'
      case 'Ester':
        return '17 Ester'

      // Poéticos
      case 'Jó':
        return '18 Jó'
      case 'Salmos':
        return '19 Salmos'
      case 'Provérbios':
        return '20 Provérbios'
      case 'Eclesiastes':
        return '21 Eclesiastes'
      case 'Cânticos':
        return '22 Cânticos'

      // Profetas maiores
      case 'Isaías':
        return '23 Isaías'
      case 'Jeremias':
        return '24 Jeremias'
      case 'Lamentações':
        return '25 Lamentações'
      case 'Ezequiel':
        return '26 Ezequiel'
      case 'Daniel':
        return '27 Daniel'

      // Profetas menores
      case 'Oséias':
        return '28 Oséias'
      case 'Joel':
        return '29 Joel'
      case 'Amós':
        return '30 Amós'
      case 'Obadias':
        return '31 Obadias'
      case 'Jonas':
        return '32 Jonas'
      case 'Miquéias':
        return '33 Miquéias'
      case 'Naum':
        return '34 Naum'
      case 'Habacuque':
        return '35 Habacuque'
      case 'Sofonias':
        return '36 Sofonias'
      case 'Ageu':
        return '37 Ageu'
      case 'Zacarias':
        return '38 Zacarias'
      case 'Malaquias':
        return '39 Malaquias'

      // Evangelhos
      case 'Mateus':
        return '40 Mateus'
      case 'Marcos':
        return '41 Marcos'
      case 'Lucas':
        return '42 Lucas'
      case 'João':
        return '43 João'

      // História da igreja
      case 'Atos':
        return '44 Atos'

      // Epístolas paulinas
      case 'Romanos':
        return '45 Romanos'
      case '1 Coríntios':
        return '46 1 Coríntios'
      case '2 Coríntios':
        return '47 2 Coríntios'
      case 'Gálatas':
        return '48 Gálatas'
      case 'Efésios':
        return '49 Efésios'
      case 'Filipenses':
        return '50 Filipenses'
      case 'Colossenses':
        return '51 Colossenses'
      case '1 Tessalonicenses':
        return '52 1 Tessalonicenses'
      case '2 Tessalonicenses':
        return '53 2 Tessalonicenses'
      case '1 Timóteo':
        return '54 1 Timóteo'
      case '2 Timóteo':
        return '55 2 Timóteo'
      case 'Tito':
        return '56 Tito'
      case 'Filemom':
        return '57 Filemom'

      // Epístolas gerais
      case 'Hebreus':
        return '58 Hebreus'
      case 'Tiago':
        return '59 Tiago'
      case '1 Pedro':
        return '60 1 Pedro'
      case '2 Pedro':
        return '61 2 Pedro'
      case '1 João':
        return '62 1 João'
      case '2 João':
        return '63 2 João'
      case '3 João':
        return '64 3 João'
      case 'Judas':
        return '65 Judas'

      // Apocalíptico
      case 'Apocalipse':
        return '66 Apocalipse'

      default:
        return 'não encontrado'
    }
  }

  // remove acentos e normaliza para comparar
  protected normalizeBookName(str: string) {
    return str
      .toLowerCase()
      .normalize('NFD') // separa acentos
      .replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/\s+/g, ' ') // normaliza espaçamentos
  }

  protected abreviaLivro(nome: string) {
    const mapa: Record<string, string> = {
      genesis: 'Gn',
      exodo: 'Êx',
      levitico: 'Lv',
      numeros: 'Nm',
      deuteronomio: 'Dt',
      josue: 'Js',
      juizes: 'Jz',
      rute: 'Rt',
      '1 samuel': '1Sm',
      '2 samuel': '2Sm',
      '1 reis': '1Rs',
      '2 reis': '2Rs',
      '1 cronicas': '1Cr',
      '2 cronicas': '2Cr',
      esdras: 'Ed',
      nemias: 'Ne',
      ester: 'Et',
      jo: 'Jó',
      salmos: 'Sl',
      proverbios: 'Pv',
      eclesiastes: 'Ec',
      canticos: 'Ct',
      isaias: 'Is',
      jeremias: 'Jr',
      lamentacoes: 'Lm',
      ezequiel: 'Ez',
      daniel: 'Dn',
      oseias: 'Os',
      joel: 'Jl',
      amós: 'Am',
      obadias: 'Ob',
      jonas: 'Jn',
      miqueias: 'Mq',
      naum: 'Na',
      habacuque: 'Hc',
      sofonias: 'Sf',
      ageu: 'Ag',
      zacarias: 'Zc',
      malaquias: 'Ml',

      mateus: 'Mt',
      marcos: 'Mc',
      lucas: 'Lc',
      joao: 'Jo',
      atos: 'At',
      romanos: 'Rm',
      '1 corintios': '1Co',
      '2 corintios': '2Co',
      galatas: 'Gl',
      efesios: 'Ef',
      filipenses: 'Fp',
      colossenses: 'Cl',
      '1 tessalonicenses': '1Ts',
      '2 tessalonicenses': '2Ts',
      '1 timoteo': '1Tm',
      '2 timoteo': '2Tm',
      tito: 'Tt',
      filemom: 'Fm',
      hebreus: 'Hb',
      tiago: 'Tg',
      '1 pedro': '1Pe',
      '2 pedro': '2Pe',
      '1 joao': '1Jo',
      '2 joao': '2Jo',
      '3 joao': '3Jo',
      judas: 'Jd',
      apocalipse: 'Ap',
    }

    const chave = this.normalizeBookName(nome)
    return mapa[chave] || 'não encontrado' // retorna null se não encontrar
  }

  // preenche com zeros; ex: ("Sl", 3) → "003"
  protected capZeroPadded(livroAbrev: string, capitulo: number) {
    const capitulosPorLivro: Record<string, number> = {
      Gn: 50,
      Êx: 40,
      Lv: 27,
      Nm: 36,
      Dt: 34,
      Js: 24,
      Jz: 21,
      Rt: 4,
      '1Sm': 31,
      '2Sm': 24,
      '1Rs': 22,
      '2Rs': 25,
      '1Cr': 29,
      '2Cr': 36,
      Ed: 10,
      Ne: 13,
      Et: 10,
      Jó: 42,
      Sl: 150,
      Pv: 31,
      Ec: 12,
      Ct: 8,
      Is: 66,
      Jr: 52,
      Lm: 5,
      Ez: 48,
      Dn: 12,
      Os: 14,
      Jl: 3,
      Am: 9,
      Ob: 1,
      Jn: 4,
      Mq: 7,
      Na: 3,
      Hc: 3,
      Sf: 3,
      Ag: 2,
      Zc: 14,
      Ml: 4,

      Mt: 28,
      Mc: 16,
      Lc: 24,
      Jo: 21,
      At: 28,
      Rm: 16,
      '1Co': 16,
      '2Co': 13,
      Gl: 6,
      Ef: 6,
      Fp: 4,
      Cl: 4,
      '1Ts': 5,
      '2Ts': 3,
      '1Tm': 6,
      '2Tm': 4,
      Tt: 3,
      Fm: 1,
      Hb: 13,
      Tg: 5,
      '1Pe': 5,
      '2Pe': 3,
      '1Jo': 5,
      '2Jo': 1,
      '3Jo': 1,
      Jd: 1,
      Ap: 22,
    }
    const max = capitulosPorLivro[livroAbrev]
    if (!max) return String(capitulo) // livro não encontrado

    // número de dígitos do maior capítulo
    const digits = String(max).length

    // preenche à esquerda
    return String(capitulo).padStart(digits, '0')
  }

  protected formatVerseNumber(verseNumber: number | string): string {
    const verseNumStr2 = verseNumber.toString()
    const verseNumLink = this.getVerseLink(Number(verseNumber))
    const verseNumberFormatted = verseNumLink || verseNumStr2

    switch (this.settings.verseNumberFormatting) {
      case BibleVerseNumberFormat.Period:
        return verseNumberFormatted + '. '
      case BibleVerseNumberFormat.PeriodParenthesis:
        return verseNumberFormatted + '.) '
      case BibleVerseNumberFormat.Parenthesis:
        return verseNumberFormatted + ') '
      case BibleVerseNumberFormat.Dash:
        return verseNumberFormatted + ' - '
      case BibleVerseNumberFormat.NumberOnly:
        return verseNumberFormatted + ' '
      case BibleVerseNumberFormat.SuperScript:
        return `<sup>${verseNumberFormatted}</sup> `
      case BibleVerseNumberFormat.SuperScriptBold:
        return `<sup>**${verseNumberFormatted}**</sup> `
      case BibleVerseNumberFormat.SuperScriptItalic:
        return `<sup>*${verseNumberFormatted}*</sup> `
      case BibleVerseNumberFormat.Bold:
        return `**${verseNumberFormatted}** `
      case BibleVerseNumberFormat.Italic:
        return `*${verseNumberFormatted}* `
      case BibleVerseNumberFormat.None:
        return ' '
      default:
        return verseNumberFormatted + '. '
    }
  }
}
