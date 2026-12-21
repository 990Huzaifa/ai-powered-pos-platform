import { useEffect, useMemo, useState } from "react";
import { Building2, Search, Mail, Phone, MapPin, Loader2, RefreshCw } from "lucide-react";
import { StatusBadge } from "../components/StatusBadge";
import { apiJson } from "../utils/api";

type ApiCustomer = {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  country?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  email_verified_at?: string | null;
};

type CustomerListResponse = {
  data: ApiCustomer[];
  meta?: {
    page: number;
    limit: number;
  };
};

const formatDate = (value?: string) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
};

export default function Customers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ApiCustomer | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadCustomers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiJson<CustomerListResponse>("platform/customer?page=1&limit=100");
      setCustomers(response.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }

    let cancelled = false;

    const loadDetail = async () => {
      setDetailLoading(true);
      try {
        const detail = await apiJson<ApiCustomer>(`platform/customer/${selectedId}`);
        if (!cancelled) setSelected(detail);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load customer.");
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    };

    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter(
      (customer) =>
        customer.fullName.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query),
    );
  }, [customers, searchQuery]);

  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.isActive).length;
    const inactive = total - active;
    const verified = customers.filter((c) => Boolean(c.email_verified_at)).length;
    return { total, active, inactive, verified };
  }, [customers]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">Platform customer accounts</p>
        </div>
        <button
          type="button"
          onClick={() => void loadCustomers()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-black/10 p-4">
          <p className="text-sm text-muted-foreground">Total Customers</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-black/10 p-4">
          <p className="text-sm text-muted-foreground">Active</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{stats.active}</p>
        </div>
        <div className="bg-white rounded-lg border border-black/10 p-4">
          <p className="text-sm text-muted-foreground">Inactive</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{stats.inactive}</p>
        </div>
        <div className="bg-white rounded-lg border border-black/10 p-4">
          <p className="text-sm text-muted-foreground">Verified</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">{stats.verified}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-black/10 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search customers by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-black/10 rounded-lg text-sm bg-muted/40 focus:outline-none focus:ring-2 focus:ring-foreground"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mr-2 size-5 animate-spin" />
          Loading customers…
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCustomers.length === 0 ? (
            <div className="lg:col-span-2 rounded-xl border border-black/10 bg-white p-10 text-center text-sm text-muted-foreground">
              No customers found.
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div key={customer.id} className="bg-white rounded-xl border border-black/10 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3">
                    <div className="size-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-secondary">
                      <Building2 className="size-6 text-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{customer.fullName}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5 font-mono">{customer.id}</p>
                    </div>
                  </div>
                  <StatusBadge status={customer.isActive ? "ACTIVE" : "SUSPENDED"} size="sm" />
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="size-4" />
                    {customer.email}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="size-4" />
                    {customer.phone || "—"}
                  </div>
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="size-4 mt-0.5 flex-shrink-0" />
                    {customer.country || "—"}
                  </div>
                </div>

                <div className="pt-4 border-t border-black/10 flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">Joined {formatDate(customer.createdAt)}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedId(customer.id)}
                    className="px-3 py-2 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {selectedId ? (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full">
            <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-foreground">Customer Details</h2>
                <p className="text-sm text-muted-foreground mt-1">Platform account</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-4">
              {detailLoading || !selected ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="mr-2 size-5 animate-spin" />
                  Loading…
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-muted-foreground">Name</p>
                    <p className="text-sm font-medium text-foreground">{selected.fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-medium text-foreground">{selected.email}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="text-sm font-medium text-foreground">{selected.phone || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Country</p>
                      <p className="text-sm font-medium text-foreground">{selected.country || "—"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <p className="text-sm font-medium text-foreground">{selected.isActive ? "Active" : "Inactive"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Joined</p>
                      <p className="text-sm font-medium text-foreground">{formatDate(selected.createdAt)}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
