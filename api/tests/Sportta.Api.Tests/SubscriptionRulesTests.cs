using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class SubscriptionRulesTests
{
    private static readonly DateTimeOffset Start = new(2030, 3, 1, 12, 0, 0, TimeSpan.Zero);
    private static readonly TimeSpan Day = TimeSpan.FromDays(1);

    private readonly Subscription _subscription = Subscription.StartTrial(Guid.NewGuid(), Start, 129_900);

    private DateTimeOffset TrialEnd => _subscription.TrialEndsAt;

    [Fact]
    public void Starts_a_trial_of_fifteen_days()
    {
        Assert.Equal(Start.AddDays(15), _subscription.TrialEndsAt);
        Assert.False(_subscription.HasPaid);
    }

    [Fact]
    public void Allows_full_use_during_the_trial_and_counts_days_left()
    {
        var access = _subscription.AccessAt(Start.AddDays(10).AddHours(1));

        Assert.Equal(AccessState.Trial, access.State);
        Assert.Equal(5, access.DaysLeft);
        Assert.True(access.AllowsUse);
    }

    [Fact]
    public void Keeps_the_last_trial_instant_in_trial()
    {
        var access = _subscription.AccessAt(TrialEnd - TimeSpan.FromSeconds(1));

        Assert.Equal(AccessState.Trial, access.State);
        Assert.Equal(1, access.DaysLeft);
    }

    [Fact]
    public void Enters_grace_exactly_when_the_trial_ends()
    {
        var access = _subscription.AccessAt(TrialEnd);

        Assert.Equal(AccessState.Grace, access.State);
        Assert.Equal(5, access.DaysLeft);
        Assert.True(access.AllowsUse);
    }

    [Fact]
    public void Stays_in_grace_until_the_fifth_day_ends()
    {
        var access = _subscription.AccessAt(TrialEnd + 5 * Day - TimeSpan.FromSeconds(1));

        Assert.Equal(AccessState.Grace, access.State);
        Assert.Equal(1, access.DaysLeft);
    }

    [Fact]
    public void Blocks_exactly_when_the_grace_ends()
    {
        var access = _subscription.AccessAt(TrialEnd + 5 * Day);

        Assert.Equal(AccessState.Blocked, access.State);
        Assert.Equal(BlockReason.Unpaid, access.Reason);
        Assert.False(access.AllowsUse);
    }

    [Fact]
    public void Pays_the_first_month_chained_to_the_end_of_the_trial_when_paid_early()
    {
        var period = _subscription.ApplyPayment(Start.AddDays(3));

        Assert.Equal(TrialEnd, period.Start);
        Assert.Equal(TrialEnd.AddMonths(1), period.End);
        Assert.Equal(AccessState.Paid, _subscription.AccessAt(Start.AddDays(3)).State);
    }

    [Fact]
    public void Pays_the_first_month_chained_when_paid_inside_the_grace()
    {
        var period = _subscription.ApplyPayment(TrialEnd + 3 * Day);

        Assert.Equal(TrialEnd, period.Start);
        Assert.Equal(AccessState.Paid, _subscription.AccessAt(TrialEnd + 3 * Day).State);
    }

    [Fact]
    public void Starts_a_new_month_from_the_payment_when_paid_after_the_block()
    {
        var paidAt = TrialEnd + 9 * Day;

        var period = _subscription.ApplyPayment(paidAt);

        Assert.Equal(paidAt, period.Start);
        Assert.Equal(paidAt.AddMonths(1), period.End);
        Assert.Equal(AccessState.Paid, _subscription.AccessAt(paidAt).State);
    }

    [Fact]
    public void Previews_the_same_period_it_later_applies()
    {
        var now = TrialEnd + 2 * Day;
        var preview = _subscription.NextPeriod(now);

        Assert.Equal(preview, _subscription.ApplyPayment(now));
    }

    [Fact]
    public void Chains_the_second_month_to_the_end_of_the_first()
    {
        _subscription.ApplyPayment(TrialEnd);
        var secondPaidAt = _subscription.ValidUntil - 2 * Day;

        var period = _subscription.ApplyPayment(secondPaidAt);

        Assert.Equal(TrialEnd.AddMonths(1), period.Start);
        Assert.Equal(TrialEnd.AddMonths(2), period.End);
    }

    [Fact]
    public void Does_not_drift_after_a_short_month()
    {
        var subscription = new Subscription
        {
            BusinessId = Guid.NewGuid(),
            MonthlyPrice = 1,
            TrialEndsAt = new DateTimeOffset(2030, 1, 31, 12, 0, 0, TimeSpan.FromHours(-5))
        };

        var first = subscription.ApplyPayment(subscription.TrialEndsAt);
        var second = subscription.ApplyPayment(first.End - 2 * Day);

        Assert.Equal(new DateTime(2030, 2, 28, 12, 0, 0), first.End.DateTime);
        Assert.Equal(new DateTime(2030, 3, 31, 12, 0, 0), second.End.DateTime);
    }

    [Fact]
    public void Refuses_to_pay_again_before_the_renewal_window_opens()
    {
        _subscription.ApplyPayment(Start);

        var error = Assert.Throws<DomainException>(() => _subscription.ApplyPayment(Start.AddDays(20)));

        Assert.Equal("SUBSCRIPTION_NOT_RENEWABLE", error.Code);
    }

    [Fact]
    public void Opens_the_renewal_window_seven_days_before_the_paid_month_ends()
    {
        _subscription.ApplyPayment(Start);
        var end = _subscription.ValidUntil;

        Assert.False(_subscription.CanRenew(end - 8 * Day));
        Assert.True(_subscription.CanRenew(end - 7 * Day));
        Assert.True(_subscription.CanRenew(end + 3 * Day));
    }

    [Fact]
    public void Allows_paying_at_any_time_during_the_unpaid_trial()
    {
        Assert.True(_subscription.CanRenew(Start));
        Assert.True(_subscription.CanRenew(Start.AddDays(14)));
    }

    [Fact]
    public void Blocks_a_paid_month_after_its_own_grace()
    {
        _subscription.ApplyPayment(Start);
        var end = _subscription.CurrentPeriodEnd!.Value;

        Assert.Equal(AccessState.Grace, _subscription.AccessAt(end).State);
        Assert.Equal(AccessState.Blocked, _subscription.AccessAt(end + 5 * Day).State);
    }

    [Fact]
    public void Increments_the_version_on_every_change()
    {
        _subscription.ApplyPayment(Start);
        _subscription.Suspend();
        _subscription.Reactivate();

        Assert.Equal(3, _subscription.Version);
    }

    [Fact]
    public void Blocks_a_suspended_subscription_even_inside_the_trial()
    {
        _subscription.Suspend();

        var access = _subscription.AccessAt(Start.AddDays(1));

        Assert.Equal(BlockReason.Suspended, access.Reason);
        Assert.False(access.AllowsUse);
    }

    [Fact]
    public void Restores_access_when_reactivated()
    {
        _subscription.Suspend();
        _subscription.Reactivate();

        Assert.True(_subscription.AccessAt(Start.AddDays(1)).AllowsUse);
    }

    [Fact]
    public void Blocks_and_stops_renewals_when_canceled()
    {
        _subscription.Cancel();

        Assert.Equal(BlockReason.Canceled, _subscription.AccessAt(Start.AddDays(1)).Reason);
        Assert.False(_subscription.CanRenew(Start.AddDays(1)));
    }

    [Fact]
    public void Extends_a_running_trial_from_its_end()
    {
        _subscription.ExtendTrial(10, Start.AddDays(2));

        Assert.Equal(Start.AddDays(25), _subscription.TrialEndsAt);
    }

    [Fact]
    public void Extends_a_lapsed_trial_from_today()
    {
        var now = TrialEnd + 30 * Day;

        _subscription.ExtendTrial(7, now);

        Assert.Equal(now.AddDays(7), _subscription.TrialEndsAt);
        Assert.True(_subscription.AccessAt(now).AllowsUse);
    }

    [Fact]
    public void Refuses_to_extend_the_trial_after_a_payment()
    {
        _subscription.ApplyPayment(Start);

        Assert.Equal("TRIAL_OVER", Assert.Throws<DomainException>(() => _subscription.ExtendTrial(5, Start)).Code);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-3)]
    public void Refuses_to_extend_the_trial_by_a_non_positive_number_of_days(int days)
    {
        Assert.Equal("INVALID_DAYS", Assert.Throws<DomainException>(() => _subscription.ExtendTrial(days, Start)).Code);
    }

    [Fact]
    public void Treats_a_business_without_subscription_as_blocked()
    {
        Assert.False(SubscriptionAccess.Missing.AllowsUse);
    }
}
