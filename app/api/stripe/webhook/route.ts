import { stripe } from "../../../lib/stripe";
import { supabaseAdmin } from "../../../lib/supabase-admin";
import { headers } from "next/headers";
import Stripe from "stripe";

export async function POST(req: Request) {
    const body = await req.text();
    const sig = (await headers()).get("Stripe-Signature") as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;

    try {
        if (!sig || !webhookSecret) {
            console.error("Webhook Error: Missing Stripe-Signature or Webhook Secret");
            return Response.json({ error: "Missing signature or secret" }, { status: 400 });
        }
        event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } catch (err: any) {
        console.error(`Webhook Signature Verification Failed: ${err.message}`);
        return Response.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    const { type, data } = event;
    console.log(`[Stripe Webhook] Received event: ${type}`);

    try {
        switch (type) {
            case "checkout.session.completed": {
                const session = data.object as Stripe.Checkout.Session;
                const customerId = session.customer as string;
                const supabaseUUID = session.metadata?.supabaseUUID;

                console.log(`[Stripe Webhook] Processing checkout.session.completed - customerId: ${customerId}, supabaseUUID: ${supabaseUUID}`);

                if (supabaseUUID) {
                    const { error } = await supabaseAdmin
                        .from("profiles")
                        .update({
                            subscription_status: "active",
                            stripe_customer_id: customerId
                        })
                        .eq("id", supabaseUUID);
                    if (error) console.error(`[Stripe Webhook] Error updating profile by UUID: ${error.message}`);
                    else console.log(`[Stripe Webhook] Successfully updated profile status to active via UUID.`);
                } else {
                    const { error } = await supabaseAdmin
                        .from("profiles")
                        .update({ subscription_status: "active" })
                        .eq("stripe_customer_id", customerId);
                    if (error) console.error(`[Stripe Webhook] Error updating profile by CustomerID: ${error.message}`);
                    else console.log(`[Stripe Webhook] Successfully updated profile status to active via CustomerID.`);
                }
                break;
            }

            case "customer.subscription.deleted": {
                const subscription = data.object as Stripe.Subscription;
                const customerId = subscription.customer as string;

                // Revoke access
                await supabaseAdmin
                    .from("profiles")
                    .update({ subscription_status: "expired" })
                    .eq("stripe_customer_id", customerId);
                break;
            }

            case "customer.subscription.updated": {
                const subscription = data.object as Stripe.Subscription;
                const customerId = subscription.customer as string;

                // Sync status (e.g. past_due, active, trialing)
                await supabaseAdmin
                    .from("profiles")
                    .update({ subscription_status: subscription.status })
                    .eq("stripe_customer_id", customerId);
                break;
            }

            default:
                console.log(`Unhandled event type: ${type}`);
        }
    } catch (err: any) {
        console.error(`Supabase Sync Error: ${err.message}`);
        return Response.json({ error: "Sync failed" }, { status: 500 });
    }

    return Response.json({ received: true });
}