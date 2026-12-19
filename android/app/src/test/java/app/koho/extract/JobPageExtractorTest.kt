package app.koho.extract

import app.koho.domain.CompanyType
import app.koho.domain.HousingAllowance
import app.koho.domain.SourceId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class JobPageExtractorTest {
    private val jsonLd = """
        <!doctype html>
        <html><head>
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "JobPosting",
          "title": "Backend Engineer",
          "description": "<p>自社開発. 住宅手当あり. 週3リモート. TypeScript and Go.</p>",
          "hiringOrganization": { "@type": "Organization", "name": "Fixture Harbor" },
          "jobLocation": { "@type": "Place", "address": { "@type": "PostalAddress", "addressRegion": "東京都", "addressLocality": "港区" } },
          "baseSalary": { "@type": "MonetaryAmount", "currency": "JPY", "value": { "@type": "QuantitativeValue", "minValue": 6000000, "maxValue": 9000000, "unitText": "YEAR" } },
          "employmentType": "FULL_TIME"
        }
        </script>
        </head><body><p>login chrome</p></body></html>
    """.trimIndent()

    private val openGraph = """
        <!doctype html><head>
        <meta property="og:title" content="Backend Engineer / Fixture Harbor" />
        <meta property="og:description" content="年収600万円〜800万円 東京都渋谷区 週4リモート 自社開発" />
        <meta property="og:site_name" content="Green" />
        </head><body><p>詳細はログイン後</p></body>
    """.trimIndent()

    private val loginWall = """
        <!doctype html><head><title>ログイン | BizReach</title></head>
        <body><h1>ログイン</h1><p>会員登録してはじめる</p><a href="/sign_in">サインイン</a></body>
    """.trimIndent()

    @Test
    fun jsonLdJobPostingConvertsYenToMan() {
        val result = JobPageExtractor.extractJobPage(jsonLd, "https://example.com/jobs/fixture")
        assertFalse(result.loginWall)
        assertEquals("JSON-LD", result.via)
        assertEquals("Fixture Harbor", result.patch.companyName)
        assertEquals("Backend Engineer", result.patch.position)
        assertEquals(600, result.patch.salaryMin)
        assertEquals(900, result.patch.salaryMax)
        assertEquals("東京都 港区", result.patch.location)
        assertEquals(3, result.patch.remoteDays)
        assertEquals(CompanyType.INHOUSE, result.patch.companyType)
        assertEquals(HousingAllowance.YES, result.patch.housingAllowance)
        assertTrue(result.patch.notes!!.contains("正社員"))
    }

    @Test
    fun openGraphFallbackIgnoresBoardName() {
        val result = JobPageExtractor.extractJobPage(openGraph, "https://www.green-japan.com/job/fixture")
        assertEquals("Open Graph", result.via)
        assertEquals("Backend Engineer", result.patch.position)
        assertEquals("Fixture Harbor", result.patch.companyName)
        assertEquals(SourceId.GREEN, result.patch.source)
        assertEquals(600, result.patch.salaryMin)
        assertEquals(4, result.patch.remoteDays)
    }

    @Test
    fun loginWallDoesNotInventAPosting() {
        val result = JobPageExtractor.extractJobPage(loginWall, "https://www.bizreach.jp/login")
        assertTrue(result.loginWall)
        assertNull(result.patch.companyName)
        assertEquals(SourceId.BIZREACH, result.patch.source)
    }

    @Test
    fun pastedJapaneseTextFillsSignals() {
        val result = JobPageExtractor.extractJobText(
            listOf(
                "会社名: 株式会社Fixture Harbor",
                "職種: バックエンドエンジニア",
                "年収: 600万円〜800万円",
                "勤務地: 東京都渋谷区",
                "週3リモート",
                "自社開発",
                "住宅手当あり",
            ).joinToString("\n"),
            "https://findy-code.io/jobs/fixture",
        )
        assertEquals("붙여넣은 글", result.via)
        assertEquals("株式会社Fixture Harbor", result.patch.companyName)
        assertEquals("バックエンドエンジニア", result.patch.position)
        assertEquals(600, result.patch.salaryMin)
        assertEquals(SourceId.FINDY, result.patch.source)
        assertEquals(HousingAllowance.YES, result.patch.housingAllowance)
        assertTrue(result.salaryKnown)
    }

    @Test
    fun urlGuardRejectsPrivateAndNonHttp() {
        try {
            UrlGuard.assertPublicHttpUrl("ftp://example.com/job")
            throw AssertionError("ftp should fail")
        } catch (error: GuardError) {
            assertTrue(error.message!!.contains("http"))
        }
        try {
            UrlGuard.assertPublicHttpUrl("http://127.0.0.1/job")
            throw AssertionError("localhost should fail")
        } catch (error: GuardError) {
            assertTrue(error.message!!.contains("가져올 수 없습니다"))
        }
        assertEquals("https://jobs.example.com/a", UrlGuard.assertPublicHttpUrl("https://jobs.example.com/a").toString())
    }
}
