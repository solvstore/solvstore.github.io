// Owner-only calls. Kept out of the shop bundle: only the admin app imports this.

import { auth, authToken, request, SUPABASE_URL } from './remote';

const KEY = 'sb_publishable_wL5ySqDuHJY2tCcW_uK9xg_hY7J_8qx';

export type AdminProductRow = Record<string, any>;

async function requireToken(): Promise<string> {
    const token = await authToken();
    if (!token) throw new Error('NO_SESSION');
    return token;
}

export const admin = {
    async isOwner(): Promise<boolean> {
        const session = auth.session();
        if (!session) return false;
        const token = await requireToken();
        const rows = (await request('/rest/v1/store_admins?select=user_id&user_id=eq.' + encodeURIComponent(session.id), { token })) as any[];
        return Array.isArray(rows) && rows.length > 0;
    },

    async products(): Promise<AdminProductRow[]> {
        const token = await requireToken();
        return (await request('/rest/v1/products?select=*&order=sort_order.asc', { token })) as AdminProductRow[];
    },

    async saveProduct(row: AdminProductRow): Promise<void> {
        const token = await requireToken();
        const existing = row.id ? await request('/rest/v1/products?select=id&id=eq.' + encodeURIComponent(row.id), { token }) : [];
        if (Array.isArray(existing) && existing.length) {
            await request('/rest/v1/products?id=eq.' + encodeURIComponent(row.id), {
                method: 'PATCH', token, body: { ...row, updated_at: new Date().toISOString() }, headers: { Prefer: 'return=minimal' },
            });
        } else {
            await request('/rest/v1/products', { method: 'POST', token, body: [row], headers: { Prefer: 'return=minimal' } });
        }
    },

    async deleteProduct(id: string): Promise<void> {
        const token = await requireToken();
        await request('/rest/v1/products?id=eq.' + encodeURIComponent(id), { method: 'DELETE', token, headers: { Prefer: 'return=minimal' } });
    },


    async campaigns(): Promise<any[]> {
        const token = await requireToken();
        return (await request('/rest/v1/campaigns?select=*&order=created_at.desc', { token })) as any[];
    },

    async saveCampaign(row: Record<string, any>): Promise<void> {
        const token = await requireToken();
        if (row.id) {
            await request('/rest/v1/campaigns?id=eq.' + encodeURIComponent(row.id), { method: 'PATCH', token, body: { ...row }, headers: { Prefer: 'return=minimal' } });
        } else {
            await request('/rest/v1/campaigns', { method: 'POST', token, body: [row], headers: { Prefer: 'return=minimal' } });
        }
    },

    async deleteCampaign(id: string): Promise<void> {
        const token = await requireToken();
        await request('/rest/v1/campaigns?id=eq.' + encodeURIComponent(id), { method: 'DELETE', token, headers: { Prefer: 'return=minimal' } });
    },

    async endCampaign(id: string): Promise<void> {
        const token = await requireToken();
        await request('/rest/v1/campaigns?id=eq.' + encodeURIComponent(id), { method: 'PATCH', token, body: { active: false, ends_at: new Date().toISOString() }, headers: { Prefer: 'return=minimal' } });
    },

    async customers(): Promise<any[]> {
        const token = await requireToken();
        const rows = await request('/rest/v1/customers?select=*&order=last_order_at.desc.nullslast', { token });
        return Array.isArray(rows) ? (rows as any[]) : [];
    },

    async orders(): Promise<any[]> {
        const token = await requireToken();
        return (await request('/rest/v1/orders?select=*&order=created_at.desc', { token })) as any[];
    },

    async setOrderStatus(id: string, status: string): Promise<void> {
        const token = await requireToken();
        await request('/rest/v1/orders?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH', token, body: { status, updated_at: new Date().toISOString() }, headers: { Prefer: 'return=minimal' },
        });
    },

    async cancelOrder(id: string): Promise<{ cancelled: boolean; reason?: string; restored?: { product_id: string; qty: number }[] }> {
        const token = await requireToken();
        const raw = await request('/rest/v1/rpc/cancel_order', { method: 'POST', token, body: { p_order_id: id } });
        const row = Array.isArray(raw) ? raw[0] : raw;
        return (row || { cancelled: false, reason: 'no answer from the server' }) as { cancelled: boolean; reason?: string };
    },

    async deleteOrder(id: string): Promise<void> {
        const token = await requireToken();
        await request('/rest/v1/orders?id=eq.' + encodeURIComponent(id), { method: 'DELETE', token, headers: { Prefer: 'return=minimal' } });
    },

    async saveSettings(patch: Record<string, string>): Promise<Record<string, any>> {
        const token = await requireToken();
        // An update the policy refuses answers 204 with nothing changed, so ask for
        // the row back and treat an empty answer as a failed save.
        const rows = await request('/rest/v1/settings?id=eq.1', {
            method: 'PATCH',
            token,
            body: { ...patch, updated_at: new Date().toISOString() },
            headers: { Prefer: 'return=representation' },
        });
        const row = Array.isArray(rows) ? rows[0] : rows;
        if (!row) throw new Error('NOT_SAVED');
        return row;
    },

    async settings(): Promise<Record<string, any> | null> {
        const token = await requireToken();
        const rows = await request('/rest/v1/settings?select=*&id=eq.1', { token });
        return Array.isArray(rows) ? (rows[0] || null) : null;
    },

    async uploadImage(file: File, productId: string): Promise<string> {
        const token = await requireToken();
        const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
        const path = encodeURIComponent(productId) + '/' + Date.now() + '-' + safe;
        const response = await fetch(SUPABASE_URL + '/storage/v1/object/product-photos/' + path, {
            method: 'POST',
            headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'true' },
            body: file,
        });
        if (!response.ok) throw new Error('UPLOAD_FAILED');
        return SUPABASE_URL + '/storage/v1/object/public/product-photos/' + path;
    }
};
