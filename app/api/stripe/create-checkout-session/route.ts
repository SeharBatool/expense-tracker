import { stripe } from "../../../lib/stripe";
import { supabase } from "../../../lib/supabase";
import { supabaseAdmin } from "../../../lib/supabase-admin";

export async function POST(req: Request) {
    try {
        const { userId } = await req.json();

        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .single();

        if (profileError || !profile) {
            return Response.json({ error: "Profile not found" }, { status: 404 });
        }
        let stripeCustomerId = profile.stripe_customer_id;

        if (!stripeCustomerId) {
            // Create Stripe customer if it doesn't exist
            console.log(`[Stripe Checkout] Creating new Stripe customer for ${profile.email}`);
            const customer = await stripe.customers.create({
                email: profile.email,
                metadata: {
                    supabaseUUID: userId,
                },
            });
            stripeCustomerId = customer.id;

            // Update profile with the new customer ID using ADMIN client to bypass RLS
            const { error: updateError } = await supabaseAdmin
                .from("profiles")
                .update({ stripe_customer_id: stripeCustomerId })
                .eq("id", userId);
            
            if (updateError) {
                console.error(`[Stripe Checkout] Failed to save CustomerID: ${updateError.message}`);
            } else {
                console.log(`[Stripe Checkout] Saved Stripe CustomerID: ${stripeCustomerId}`);
            }
        }

        const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            customer: stripeCustomerId,
            line_items: [
                {
                    price: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID!,
                    quantity: 1
                }
            ],
            metadata: {
                supabaseUUID: userId,
            },
            success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?status=success`,
            cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?status=cancel`,
        });

        return Response.json({ url: session.url });
    } catch (err: any) {
        console.error("Stripe Checkout Error:", err);
        return Response.json({ error: err.message }, { status: 500 });
    }
}