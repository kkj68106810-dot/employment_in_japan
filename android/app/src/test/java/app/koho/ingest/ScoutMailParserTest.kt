package app.koho.ingest

import app.koho.domain.SourceId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ScoutMailParserTest {
    @Test
    fun findyScoutExtractsCompanySalaryRemoteAndLink() {
        val parsed = ScoutMailParser.parseRaw(FINDY)
        assertEquals("findy", parsed.parser)
        assertEquals(SourceId.FINDY, parsed.source)
        assertTrue(parsed.createScout)
        assertEquals("Fixture Recruiter", parsed.senderName)
        val job = parsed.jobs.first()
        assertEquals("株式会社Fixture Harbor", job.companyName)
        assertEquals("バックエンドエンジニア", job.position)
        assertEquals(600, job.salaryMin)
        assertEquals(900, job.salaryMax)
        assertEquals(3, job.remoteDays)
        assertEquals("東京都港区", job.location)
        assertEquals("INHOUSE", job.companyType)
        assertEquals("YES", job.housingAllowance)
        assertEquals("https://findy-code.io/matches/fixture-harbor-1", job.url)
        assertTrue(job.techStack.contains("Go"))
    }

    @Test
    fun greenDigestCreatesTwoJobsWithoutScout() {
        val parsed = ScoutMailParser.parseRaw(GREEN)
        assertEquals("green", parsed.parser)
        assertFalse(parsed.createScout)
        assertEquals(2, parsed.jobs.size)
        assertEquals("株式会社Fixture Lantern", parsed.jobs[0].companyName)
        assertEquals(700, parsed.jobs[0].salaryMin)
        assertEquals(4, parsed.jobs[0].remoteDays)
        assertEquals("SES", parsed.jobs[1].companyType)
    }

    @Test
    fun bizReachHidesConcealedCompany() {
        val parsed = ScoutMailParser.parseRaw(BIZREACH)
        assertEquals(SourceId.BIZREACH, parsed.source)
        assertTrue(parsed.createScout)
        assertEquals("非公開", parsed.jobs.first().companyName)
        assertEquals("Fixture Hunter", parsed.senderName)
    }

    companion object {
        private val FINDY = """
            X-Koho-Fixture: synthetic
            From: Findy <scout@findy-code.io>
            Subject: 【Findy】株式会社Fixture Harborからスカウトが届きました
            Date: Mon, 01 Dec 2026 10:15:00 +0900

            Fixture Harbor 様

            株式会社Fixture Harborの採用担当よりスカウトが届きました。

            【会社名】
            株式会社Fixture Harbor

            【募集ポジション】
            バックエンドエンジニア

            【年収】
            600万円〜900万円

            【勤務地】
            東京都港区（週3リモート）

            【技術スタック】
            Go, TypeScript, AWS

            自社開発のプロダクトです。住宅手当あり。雇用形態は正社員です。

            担当: Fixture Recruiter

            ▼ スカウトを確認する
            https://findy-code.io/matches/fixture-harbor-1
        """.trimIndent()

        private val GREEN = """
            X-Koho-Fixture: synthetic
            From: Green <noreply@green-japan.com>
            Subject: 【Green】あなたに合いそうな求人
            Date: Tue, 02 Dec 2026 08:00:00 +0900

            本日のおすすめです。

            ■ 株式会社Fixture Lantern / サーバーサイドエンジニア
            年収: 700万〜1000万円
            勤務地: 東京都渋谷区
            週4リモート
            自社サービス
            住宅手当支給
            TypeScript, React, PostgreSQL
            https://www.green-japan.com/company/fixture/job/lantern-1

            ■ Fixture Gate合同会社 / フロントエンドエンジニア
            年収: 400万円〜480万円
            勤務地: 大阪府大阪市
            客先常駐
            https://www.green-japan.com/company/fixture/job/gate-2
        """.trimIndent()

        private val BIZREACH = """
            X-Koho-Fixture: synthetic
            From: BizReach <scout@bizreach.jp>
            Subject: 【ビズリーチ】スカウトが届きました
            Date: Wed, 03 Dec 2026 09:00:00 +0900

            ヘッドハンター Fixture Hunter 様からスカウトです。
            企業名: 開封すると表示
            職種: バックエンドエンジニア
            年収: 650万円〜850万円
            https://www.bizreach.jp/job/fixture-1
        """.trimIndent()
    }
}
