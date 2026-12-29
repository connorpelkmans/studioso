// UNTESTED on a device (compiled in the debug build only; no emulator here)
// The two home-screen widgets: Today (Do This Next, today's tasks with a tick each, Exam Mode's countdown at the top and the Time
// Cushion line at the bottom) and Countdown (the next exam or big deadline). Both are drawn from the day the page saved
// (HomeWidgetStore), in the "Deep Blue Rings" look of the iPhone widgets (SBWLook, StudyboardHomeWidgets.swift): deep blue, or pale blue
// in light mode (res/values, values-night), a green ring for how much of the day is done, tomato for Start Focus and pink for exams.
// They move on without the app: an inexact, non-waking AlarmManager alarm redraws them at the next block of the plan and just after
// midnight (after midnight today's list comes from the week ahead, like the iPhone widgets).
package com.studyboardapp.studyboard.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.text.SpannableString
import android.text.format.DateFormat
import android.text.style.StrikethroughSpan
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import com.studyboardapp.studyboard.R
import java.util.Calendar
import java.util.Date

object HomeWidgets {
    const val ACTION_CHECK = "com.studyboardapp.studyboard.widgets.CHECK"
    const val ACTION_TICK = "com.studyboardapp.studyboard.widgets.TICK"
    const val EXTRA_TASK = "task"
    private const val MAIN = "com.studyboardapp.studyboard.MainActivity"

    private const val GREY = 0xFF8A94A6.toInt()

    private fun color(hex: String): Int = try { Color.parseColor(hex) } catch (e: Exception) { GREY }

    /** How far apart two colours are to the eye (WCAG contrast: 1 is the same, 3 is enough for shapes). */
    fun contrast(a: Int, b: Int): Double {
        fun lum(v: Int): Double {
            fun ch(n: Int): Double { val s = n / 255.0; return if (s <= 0.03928) s / 12.92 else Math.pow((s + 0.055) / 1.055, 2.4) }
            return 0.2126 * ch(Color.red(v)) + 0.7152 * ch(Color.green(v)) + 0.0722 * ch(Color.blue(v))
        }
        val x = lum(a); val y = lum(b)
        return (maxOf(x, y) + 0.05) / (minOf(x, y) + 0.05)
    }

    /** A course's colour as picked in the app, moved towards the text colour until it stands out from the background. */
    fun readable(c: Int, bg: Int, ink: Int): Int {
        var x = c
        var i = 0
        fun step(p: Int, q: Int) = Math.round(p + (q - p) * 0.12f)
        while (contrast(x, bg) < 3.2 && i < 12) {
            x = Color.rgb(step(Color.red(x), Color.red(ink)), step(Color.green(x), Color.green(ink)), step(Color.blue(x), Color.blue(ink)))
            i++
        }
        return x
    }

    private fun course(ctx: Context, hex: String): Int = readable(color(hex), ctx.getColor(R.color.sbw_bg), ctx.getColor(R.color.sbw_ink))

    /** A progress ring (a widget can't draw its own, so it's a picture). value: 0..1; tick: with a tick in the middle. */
    private fun ring(ctx: Context, value: Float, color: Int, sizeDp: Int, widthDp: Float, tick: Boolean = false): Bitmap {
        val den = ctx.resources.displayMetrics.density
        val s = Math.round(sizeDp * den).coerceAtLeast(1)
        val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = widthDp * den; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
        val half = p.strokeWidth / 2
        val box = RectF(half, half, s - half, s - half)
        p.color = ctx.getColor(R.color.sbw_ink); p.alpha = 34
        c.drawOval(box, p)
        p.color = color
        val v = value.coerceIn(0f, 1f)
        if (v >= 1f) c.drawOval(box, p) else if (v > 0f) c.drawArc(box, -90f, 360f * v, false, p)
        if (tick) {
            p.strokeWidth = s * 0.085f
            val path = android.graphics.Path().apply { moveTo(s * 0.34f, s * 0.52f); lineTo(s * 0.455f, s * 0.63f); lineTo(s * 0.67f, s * 0.395f) }
            c.drawPath(path, p)
        }
        return bmp
    }

    // how many lines a title takes (up to 2), in a width in dp
    private fun lines(ctx: Context, text: String, sp: Float, widthDp: Int): Int {
        val dm = ctx.resources.displayMetrics
        val p = Paint().apply { typeface = Typeface.create("sans-serif-medium", Typeface.BOLD); textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, dm) }
        return if (p.measureText(text) > (widthDp - 4) * dm.density) 2 else 1
    }

    /** Opens the app on a studyboard:// link (native-bridge.js passes it to the page: a task, or Today). */
    fun open(ctx: Context, link: String): PendingIntent {
        val i = Intent(Intent.ACTION_VIEW, Uri.parse(link)).setClassName(ctx.packageName, MAIN)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        return PendingIntent.getActivity(ctx, link.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun taskLink(id: String): String = "studyboard://open?task=" + Uri.encode(id)

    fun focusLink(id: String): String = "studyboard://action/focus?task=" + Uri.encode(id)

    private fun check(ctx: Context, id: String): PendingIntent {
        // the data URI keeps each row's PendingIntent apart
        val i = Intent(ctx, WidgetActionReceiver::class.java).setAction(ACTION_CHECK).setData(Uri.parse("sbw://check/" + Uri.encode(id))).putExtra(EXTRA_TASK, id)
        return PendingIntent.getBroadcast(ctx, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun clock(ctx: Context): (Long) -> String = { ms -> DateFormat.getTimeFormat(ctx).format(Date(ms)) }
    private fun clockOf(ctx: Context): (String) -> String = { hhmm ->
        val p = hhmm.split(":").mapNotNull { it.toIntOrNull() }
        if (p.size < 2) hhmm else {
            val c = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, p[0]); set(Calendar.MINUTE, p[1]) }
            DateFormat.getTimeFormat(ctx).format(c.time)
        }
    }

    fun ids(ctx: Context, cls: Class<*>): IntArray = try {
        AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, cls))
    } catch (e: Exception) { IntArray(0) }

    /** Redraws every Studyboard widget on the home screen, and sets the next redraw. */
    fun updateAll(ctx: Context) {
        val m = AppWidgetManager.getInstance(ctx) ?: return
        for (id in ids(ctx, TodayWidgetProvider::class.java)) renderToday(ctx, m, id)
        for (id in ids(ctx, CountdownWidgetProvider::class.java)) renderCountdown(ctx, m, id)
        scheduleTick(ctx)
    }

    // "Biology Final in 3 days · ready 72%"
    fun examLine(e: WCountdown): String {
        val whenTxt = when (e.days) { 0 -> "today"; 1 -> "tomorrow"; else -> "in ${e.days} days" }
        return "${e.title} $whenTxt" + (e.ready?.let { " · ready $it%" } ?: "")
    }

    // the widget's size in dp, as the launcher reports it (portrait: the narrowest width and the tallest height)
    private fun size(m: AppWidgetManager, id: Int, w0: Int, h0: Int): Pair<Int, Int> {
        val opts: Bundle? = try { m.getAppWidgetOptions(id) } catch (e: Exception) { null }
        val h = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)?.takeIf { it > 0 } ?: h0
        val w = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)?.takeIf { it > 0 } ?: w0
        return Pair(w, h)
    }

    fun renderToday(ctx: Context, m: AppWidgetManager, id: Int) {
        val (w, h) = size(m, id, 250, 200)
        m.updateAppWidget(id, todayViews(ctx, HomeWidgetStore.load(ctx), System.currentTimeMillis(), w, h))
    }

    fun renderCountdown(ctx: Context, m: AppWidgetManager, id: Int) {
        val (w, h) = size(m, id, 250, 60)
        m.updateAppWidget(id, countdownViews(ctx, HomeWidgetStore.load(ctx), System.currentTimeMillis(), w, h))
    }

    /** The Today widget for a saved day at a time and a size (dp). */
    fun todayViews(ctx: Context, day: org.json.JSONObject?, now: Long, w: Int, h: Int): RemoteViews {
        val model = HomeWidgetModel.today(day, now, clock(ctx), clockOf(ctx))
        val narrow = w < 180
        val rv = RemoteViews(ctx.packageName, if (narrow) R.layout.sbw_today_small else R.layout.sbw_today)
        rv.setOnClickPendingIntent(R.id.sbw_root, open(ctx, "studyboard://action/today"))
        if (model.setup) {
            rv.setViewVisibility(R.id.sbw_setup, View.VISIBLE)
            rv.setViewVisibility(R.id.sbw_body, View.GONE)
            return rv
        }
        rv.setViewVisibility(R.id.sbw_setup, View.GONE)
        rv.setViewVisibility(R.id.sbw_body, View.VISIBLE)
        // the day's ring: how much is done, with what's left in the middle (a tick when that's nothing)
        val left = model.total - model.done
        if (model.total > 0) {
            rv.setViewVisibility(R.id.sbw_ring, View.VISIBLE)
            rv.setImageViewBitmap(R.id.sbw_ring_img, ring(ctx, model.done.toFloat() / model.total, ctx.getColor(R.color.sbw_done),
                if (narrow) 30 else 54, if (narrow) 4.5f else 6f, left == 0))
            rv.setTextViewText(R.id.sbw_ring_text, if (left == 0) "" else left.toString())
            rv.setContentDescription(R.id.sbw_ring, "${model.done} of ${model.total} done")
        } else rv.setViewVisibility(R.id.sbw_ring, View.GONE)

        // Do This Next
        val next = model.next
        rv.setViewVisibility(R.id.sbw_next_label, if (next != null) View.VISIBLE else View.GONE)
        var hasSub = false
        if (next != null) {
            rv.setViewVisibility(R.id.sbw_next, View.VISIBLE)
            rv.setInt(R.id.sbw_next_dot, "setColorFilter", course(ctx, next.color))
            rv.setTextViewText(R.id.sbw_next_title, next.title)
            // the course and when; only when, if both don't fit (the dot still has the course's colour)
            val both = listOf(next.course, next.why).filter { it.isNotEmpty() }.joinToString(" · ")
            val sub = if (next.why.isNotEmpty() && lines(ctx, both, 12f, if (narrow) w - 28 - 13 else w - 32 - 64 - 13) > 1) next.why else both
            hasSub = sub.isNotEmpty()
            rv.setTextViewText(R.id.sbw_next_sub, sub)
            rv.setViewVisibility(R.id.sbw_next_sub_row, if (hasSub) View.VISIBLE else View.GONE)
            rv.setOnClickPendingIntent(R.id.sbw_next, open(ctx, taskLink(next.id)))
        } else rv.setViewVisibility(R.id.sbw_next, View.GONE)
        rv.setTextViewText(R.id.sbw_empty, model.empty)
        rv.setViewVisibility(R.id.sbw_empty, if (model.empty.isEmpty()) View.GONE else View.VISIBLE)

        // how much is above what follows (dp, at the normal text size)
        // (a little less room around it when it's 2 rows tall)
        val pad = if (h < 200) 14 else 16
        if (!narrow) { val px = Math.round(pad * ctx.resources.displayMetrics.density); rv.setViewPadding(R.id.sbw_root, px, px, px, px) }
        val top = if (narrow) 28 + 30 + (if (next == null) 22 else 3 + 18 * lines(ctx, next.title, 15f, w - 28) + (if (hasSub) 19 else 0))
            else 2 * pad + maxOf(54, if (next == null) 22 else 19 + 21 * lines(ctx, next.title, 17f, w - 2 * pad - 64) + (if (hasSub) 22 else 0))

        // Start Focus on it when there's room, and the Time Cushion beside it when the page sends it (2 cells wide: one or the other).
        // A small widget is Do This Next alone: one more task under it looked like a part of it
        val small = h < 200
        val gap = if (small) 8 else 12
        rv.setViewPadding(R.id.sbw_tools, 0, Math.round(gap * ctx.resources.displayMetrics.density), 0, 0)
        val showFocus = next != null && h >= top + gap + 32
        rv.setViewVisibility(R.id.sbw_focus, if (showFocus) View.VISIBLE else View.GONE)
        if (showFocus && next != null) rv.setOnClickPendingIntent(R.id.sbw_focus, open(ctx, focusLink(next.id)))
        val cu = model.cushion?.takeIf { if (showFocus) !narrow else h >= top + gap + 16 }
        if (cu != null) {
            rv.setViewVisibility(R.id.sbw_cushion, View.VISIBLE)
            rv.setTextViewText(R.id.sbw_cushion_text, cu.text)
            val res = when (cu.state) { "spare" -> R.color.sbw_spare; "tight" -> R.color.sbw_tight; else -> R.color.sbw_short }
            rv.setInt(R.id.sbw_cushion_dot, "setColorFilter", ctx.getColor(res))
        } else rv.setViewVisibility(R.id.sbw_cushion, View.GONE)
        rv.setViewVisibility(R.id.sbw_tools, if (showFocus || cu != null) View.VISIBLE else View.GONE)

        // Exam Mode: the countdown
        val tools = if (showFocus) gap + 32 else if (cu != null) gap + 16 else 0
        val exam = model.exam?.takeIf { h >= top + tools + 28 }
        if (exam != null) {
            rv.setViewVisibility(R.id.sbw_exam, View.VISIBLE)
            rv.setTextViewText(R.id.sbw_exam_text, examLine(exam))
            rv.setOnClickPendingIntent(R.id.sbw_exam, open(ctx, taskLink(exam.id)))
        } else rv.setViewVisibility(R.id.sbw_exam, View.GONE)

        // as many rows as fit (dp, at the normal text size): what's above them, then 32 a row and 18 for "+N more"
        // the rest of the day: its heading (not when it's all done: there's no Do This Next to tell it from), then as many 32dp rows as fit
        val also = next != null
        val used = top + tools + (if (exam != null) 28 else 0) + (if (also) 29 else 6)
        val fit = if (small && also) 0 else ((h - used) / 32).coerceIn(0, 8)
        rv.removeAllViews(R.id.sbw_list)
        val shown = model.tasks.take(fit)
        for (t in shown) {
            val row = RemoteViews(ctx.packageName, R.layout.sbw_today_row)
            // struck through when done (a styled text: RemoteViews can't set paint flags)
            row.setTextViewText(R.id.sbw_row_title, if (t.done) SpannableString(t.title).apply { setSpan(StrikethroughSpan(), 0, length, 0) } else t.title)
            row.setTextColor(R.id.sbw_row_title, ctx.getColor(if (t.done) R.color.sbw_muted else R.color.sbw_ink))
            row.setTextViewText(R.id.sbw_row_meta, if (t.done) "" else if (w >= 280) t.meta else t.meta.substringBefore(",").substringBefore(" since "))   // "45m today, due Fri": the first part when it's tight
            row.setTextColor(R.id.sbw_row_meta, ctx.getColor(if (t.late) R.color.sbw_short else R.color.sbw_muted))
            row.setViewVisibility(R.id.sbw_row_meta, if (narrow || t.done || t.meta.isEmpty()) View.GONE else View.VISIBLE)
            row.setImageViewResource(R.id.sbw_row_check, if (t.done) R.drawable.sbw_check_on else R.drawable.sbw_check_off)
            if (!t.done) row.setInt(R.id.sbw_row_check, "setColorFilter", course(ctx, t.color))
            row.setContentDescription(R.id.sbw_row_check, if (t.done) "${t.title}, done" else "Mark ${t.title} done")
            if (!t.done) row.setOnClickPendingIntent(R.id.sbw_row_check, check(ctx, t.id))
            row.setOnClickPendingIntent(R.id.sbw_row_title, open(ctx, taskLink(t.id)))
            rv.addView(R.id.sbw_list, row)
        }
        val more = (model.tasks.size - shown.size) + model.more
        rv.setViewVisibility(R.id.sbw_also, if (also && shown.isNotEmpty()) View.VISIBLE else View.GONE)
        rv.setTextViewText(R.id.sbw_more, "+$more more")
        rv.setViewVisibility(R.id.sbw_more, if (more > 0) View.VISIBLE else View.GONE)
        return rv
    }

    /** The Countdown widget for a saved day at a time and a size (dp). */
    @Suppress("UNUSED_PARAMETER")
    fun countdownViews(ctx: Context, day: org.json.JSONObject?, now: Long, w: Int, h: Int): RemoteViews {
        val model = HomeWidgetModel.countdown(day, now)
        val rv = RemoteViews(ctx.packageName, R.layout.sbw_countdown)
        val item = model.item
        if (model.setup) {
            rv.setViewVisibility(R.id.sbc_setup, View.VISIBLE)
            rv.setViewVisibility(R.id.sbc_body, View.GONE)
            rv.setOnClickPendingIntent(R.id.sbc_root, open(ctx, "studyboard://action/today"))
            return rv
        }
        rv.setViewVisibility(R.id.sbc_setup, View.GONE)
        rv.setViewVisibility(R.id.sbc_body, View.VISIBLE)
        val compact = h < 80   // 1 row tall: the small ring and the title
        rv.setViewVisibility(R.id.sbc_ring, if (compact || item == null) View.GONE else View.VISIBLE)
        rv.setViewVisibility(R.id.sbc_ring_small, if (compact && item != null) View.VISIBLE else View.GONE)
        rv.setViewVisibility(R.id.sbc_kind, if (item == null) View.GONE else View.VISIBLE)
        // 1 row tall: the title on up to two smaller lines (one under the kind) with nothing under it
        rv.setTextViewTextSize(R.id.sbc_title, TypedValue.COMPLEX_UNIT_SP, if (compact) 13f else 16f)
        if (item == null) {
            rv.setTextViewText(R.id.sbc_title, "Nothing due this week")
            rv.setViewVisibility(R.id.sbc_sub, View.GONE)
            rv.setOnClickPendingIntent(R.id.sbc_root, open(ctx, "studyboard://action/today"))
            return rv
        }
        // the ring fills with readiness; when that isn't known it's a whole ring in the colour
        val tint = if (item.exam) ctx.getColor(R.color.sbw_exam) else course(ctx, item.color)
        val value = (item.ready ?: 100) / 100f
        val spoken = when (item.days) { 0 -> "Today"; 1 -> "In 1 day"; else -> "In ${item.days} days" }
        if (compact) {
            rv.setImageViewBitmap(R.id.sbc_ring_small_img, ring(ctx, value, tint, 42, 4.5f))
            rv.setTextViewText(R.id.sbc_days_small, if (item.days == 0) "Today" else "${item.days}d")
            rv.setTextViewTextSize(R.id.sbc_days_small, TypedValue.COMPLEX_UNIT_SP, if (item.days == 0) 9.5f else if (item.days > 9) 12f else 14f)
            rv.setContentDescription(R.id.sbc_ring_small, spoken)
        } else {
            rv.setImageViewBitmap(R.id.sbc_ring_img, ring(ctx, value, tint, 76, 7f))
            rv.setTextViewText(R.id.sbc_days, if (item.days == 0) "Today" else item.days.toString())
            rv.setTextViewTextSize(R.id.sbc_days, TypedValue.COMPLEX_UNIT_SP, if (item.days == 0) 16f else 26f)
            rv.setTextViewText(R.id.sbc_days_label, if (item.days == 1) "day" else "days")
            rv.setViewVisibility(R.id.sbc_days_label, if (item.days == 0) View.GONE else View.VISIBLE)
            rv.setContentDescription(R.id.sbc_ring, spoken)
        }
        rv.setTextViewText(R.id.sbc_kind, if (item.exam) "Exam" else "Next deadline")
        rv.setTextColor(R.id.sbc_kind, ctx.getColor(if (item.exam) R.color.sbw_exam else R.color.sbw_muted))
        rv.setTextViewText(R.id.sbc_title, item.title)
        rv.setInt(R.id.sbc_title, "setMaxLines", if (h < 56) 1 else 2)
        val sub = listOf(item.course, item.ready?.let { "$it% ready" } ?: "").filter { it.isNotEmpty() }.joinToString(" · ")
        rv.setTextViewText(R.id.sbc_sub, sub)
        rv.setViewVisibility(R.id.sbc_sub, if (sub.isEmpty() || compact) View.GONE else View.VISIBLE)
        rv.setOnClickPendingIntent(R.id.sbc_root, open(ctx, taskLink(item.id)))
        return rv
    }

    /** The next moment a widget changes by itself: the next block of the plan starting or ending, a Focus ending, or just after
     *  midnight. Inexact and non-waking (RTC): it is delivered when the phone is next awake, which is when a widget can be seen. */
    fun scheduleTick(ctx: Context) {
        val am = ctx.getSystemService(AlarmManager::class.java) ?: return
        val pi = PendingIntent.getBroadcast(ctx, 7, Intent(ctx, WidgetActionReceiver::class.java).setAction(ACTION_TICK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (ids(ctx, TodayWidgetProvider::class.java).isEmpty() && ids(ctx, CountdownWidgetProvider::class.java).isEmpty()) { am.cancel(pi); return }
        val now = System.currentTimeMillis()
        val mid = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1); set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 5); set(Calendar.MILLISECOND, 0)
        }.timeInMillis
        var at = mid
        val d = HomeWidgetStore.load(ctx)
        val plan = d?.optJSONArray("plan")
        if (plan != null) for (i in 0 until plan.length()) {
            val s = plan.optJSONObject(i) ?: continue
            for (t in longArrayOf(s.optLong("from"), s.optLong("to"))) if (t > now && t < at) at = t
        }
        val f = d?.optJSONObject("focus")
        if (f != null && f.optBoolean("running")) { val e = f.optLong("endsAt"); if (e > now && e < at) at = e }
        am.set(AlarmManager.RTC, at + 1000, pi)
    }
}

/** Today: Do This Next and today's tasks (2x2 to 4x4). */
class TodayWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) HomeWidgets.renderToday(context, appWidgetManager, id)
        HomeWidgets.scheduleTick(context)
    }

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        HomeWidgets.renderToday(context, appWidgetManager, appWidgetId)
    }

    override fun onDisabled(context: Context) { HomeWidgets.scheduleTick(context) }
}

/** A tick on a row, the redraw alarm, and the clock or time zone changing. Not exported (the widget providers have to be, for the
 *  launcher), so no other app can tick off a student's tasks. */
class WidgetActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            HomeWidgets.ACTION_CHECK -> {
                val task = intent.getStringExtra(HomeWidgets.EXTRA_TASK) ?: return
                if (HomeWidgetStore.checkOff(context, task)) HomeWidgets.updateAll(context)
            }
            HomeWidgets.ACTION_TICK, Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_TIME_CHANGED, Intent.ACTION_LOCALE_CHANGED -> HomeWidgets.updateAll(context)
        }
    }
}

/** Countdown: the next exam or big deadline (2x1 to 4x2). */
class CountdownWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) HomeWidgets.renderCountdown(context, appWidgetManager, id)
        HomeWidgets.scheduleTick(context)
    }

    override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
        HomeWidgets.renderCountdown(context, appWidgetManager, appWidgetId)
    }

    override fun onDisabled(context: Context) { HomeWidgets.scheduleTick(context) }
}
