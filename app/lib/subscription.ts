export function hasActiveAI(profile: any) {
    if (!profile) return false;

    const status = profile.subscription_status;

    // Active subscription (including trialing via Stripe)
    if (status === "active" || status === "trialing") {
        return true;
    }

    // Local trial period
    if (profile.trial_end) {
        const now = new Date();
        const trialEnd = new Date(profile.trial_end);
        if (trialEnd > now) {
            return true;
        }
    }

    return false;
}
