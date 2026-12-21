import { useEffect, useMemo, useState } from "react";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import { Building2, Database, Package, AlertTriangle, Loader2 } from "lucide-react";
import { Link } from "react-router";
import { apiJson } from "../utils/api";
import { API_URL } from "../utils/constants";

type TenantProvisioningItem = {
  tenantId: string;
  tenantName: string;
  tenantStatus: "REGISTERED" | "PROVISIONING" | "PROVISIONED" | "FAILED" | "SUSPENDED";
  lastJobId: string | null;
  lastJobStatus: "SUCCESS" | "FAILED" | "PENDING" | "RUNNING" | null;
  lastError: string | null;
  lastUpdatedAt: string;
};

type ActivityLogItem = {
  id: string;
  action: string;
  description: string;
  createdAt: string;
  actor: { fullName?: string; email?: string } | null;
  tenant: { name?: string; code?: string } | null;
};

type ActivityLogsResponse = {
  data: ActivityLogItem[];
};

type ModuleListResponse = {
  data: { id: string; isActive: boolean }[];
};

const formatRelativeTime = (value?: string) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

export default function Dashboard() {
  const [tenants, setTenants] = useState<TenantProvisioningItem[]>([]);
  const [activities, setActivities] = useState<ActivityLogItem[]>([]);
  const [activeModules, setActiveModules] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [apiOnline, setApiOnline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const [tenantResult, activityResult, moduleResult, healthResult] = await Promise.allSettled([
          apiJson<TenantProvisioningItem[]>("platform/tenant/provisioning"),
          apiJson<ActivityLogsResponse>("platform/activity-logs?page=1&limit=8"),
          apiJson<ModuleListResponse>("platform/module"),
          fetch(API_URL).then((res) => res.ok),
        ]);

        if (cancelled) return;

        if (tenantResult.status === "fulfilled") {
          setTenants(Array.isArray(tenantResult.value) ? tenantResult.value : []);
        } else {
          throw tenantResult.reason;
        }

        if (activityResult.status === "fulfilled") {
          setActivities(activityResult.value.data ?? []);
        }

        if (moduleResult.status === "fulfilled") {
          setActiveModules((moduleResult.value.data ?? []).filter((item) => item.isActive).length);
        }

        setApiOnline(healthResult.status === "fulfilled" && Boolean(healthResult.value));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const total = tenants.length;
    const provisioned = tenants.filter((t) => t.tenantStatus === "PROVISIONED").length;
    const provisioning = tenants.filter((t) => t.tenantStatus === "PROVISIONING").length;
    const failed = tenants.filter((t) => t.tenantStatus === "FAILED").length;

    return [
      {
        title: "Total Tenants",
        value: total,
        subtitle: `${provisioning} provisioning`,
        icon: Building2,
      },
      {
        title: "Active Databases",
        value: provisioned,
        subtitle: total ? `${Math.round((provisioned / total) * 100)}% provisioned` : "No tenants yet",
        icon: Database,
      },
      {
        title: "Active Modules",
        value: activeModules,
        subtitle: "platform catalog",
        icon: Package,
      },
      {
        title: "Failed Provisions",
        value: failed,
        subtitle: failed ? "requires attention" : "all clear",
        icon: AlertTriangle,
      },
    ];
  }, [tenants, activeModules]);

  const recentTenants = useMemo(
    () =>
      [...tenants]
        .sort((a, b) => +new Date(b.lastUpdatedAt) - +new Date(a.lastUpdatedAt))
        .slice(0, 5),
    [tenants],
  );

  const provisioningJobs = tenants.filter(
    (t) =>
      t.tenantStatus === "PROVISIONING" ||
      t.lastJobStatus === "RUNNING" ||
      t.lastJobStatus === "PENDING",
  ).length;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-muted-foreground">
        <Loader2 className="mr-2 size-5 animate-spin" />
        Loading dashboard…
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Welcome to Salevince Platform Control Plane</p>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className="lg:col-span-2 bg-white rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(0, 0, 0, 0.1)", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
        >
          <div
            className="px-6 py-5 border-b flex items-center justify-between"
            style={{ borderColor: "rgba(0, 0, 0, 0.1)" }}
          >
            <div>
              <h2 className="text-foreground">Recent Tenants</h2>
              <p className="text-sm text-muted-foreground">Latest tenant registrations</p>
            </div>
            <Link to="/master/tenants" className="text-sm font-medium hover:underline text-foreground">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/60">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Tenant
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Job
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentTenants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-sm text-muted-foreground text-center">
                      No tenants found.
                    </td>
                  </tr>
                ) : (
                  recentTenants.map((tenant, index) => (
                    <tr
                      key={tenant.tenantId}
                      className="transition-colors hover:bg-black/[0.03]"
                      style={{ borderTop: index > 0 ? "1px solid rgba(0, 0, 0, 0.08)" : "none" }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          to={`/master/tenants/${tenant.tenantId}`}
                          className="text-sm font-medium hover:underline text-foreground"
                        >
                          {tenant.tenantName}
                        </Link>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={tenant.tenantStatus} size="sm" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                        {tenant.lastJobStatus || "—"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                        {formatRelativeTime(tenant.lastUpdatedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div
          className="bg-white rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(0, 0, 0, 0.1)", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
        >
          <div className="px-6 py-5 border-b" style={{ borderColor: "rgba(0, 0, 0, 0.1)" }}>
            <h2 className="text-foreground">Recent Activity</h2>
            <p className="text-sm text-muted-foreground">Platform events</p>
          </div>

          <div className="p-6 space-y-5 max-h-96 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activity.</p>
            ) : (
              activities.map((activity) => (
                <div key={activity.id} className="flex gap-3">
                  <div className="mt-1 size-2 rounded-full flex-shrink-0 bg-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{activity.action}</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {activity.tenant?.name || activity.description || "—"}
                    </p>
                    <p className="text-xs mt-1 text-muted-foreground">
                      {activity.actor?.fullName || activity.actor?.email || "system"} ·{" "}
                      {formatRelativeTime(activity.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div
        className="bg-white rounded-2xl p-6"
        style={{ border: "1px solid rgba(0, 0, 0, 0.1)", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-foreground">System Health</h2>
            <p className="text-sm text-muted-foreground">{apiOnline ? "API reachable" : "API unreachable"}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: apiOnline ? "#10B981" : "#EF4444" }} />
            <span className="text-sm font-medium" style={{ color: apiOnline ? "#10B981" : "#EF4444" }}>
              {apiOnline ? "Healthy" : "Down"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-muted/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">API Gateway</span>
              <span
                className="text-xs font-medium px-2 py-1 rounded-full"
                style={{
                  color: apiOnline ? "#10B981" : "#EF4444",
                  backgroundColor: apiOnline ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                }}
              >
                {apiOnline ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {API_URL.replace(/^https?:\/\//, "")}
            </p>
            <p className="text-xs text-muted-foreground">Base URL</p>
          </div>

          <div className="p-5 rounded-xl bg-muted/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Tenants</span>
              <span
                className="text-xs font-medium px-2 py-1 rounded-full"
                style={{ color: "#0a0a0a", backgroundColor: "rgba(0, 0, 0, 0.06)" }}
              >
                LIVE
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">{tenants.length}</p>
            <p className="text-xs text-muted-foreground">Tracked in master DB</p>
          </div>

          <div className="p-5 rounded-xl bg-muted/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Provisioning</span>
              <span
                className="text-xs font-medium px-2 py-1 rounded-full"
                style={{
                  color: provisioningJobs ? "#F59E0B" : "#10B981",
                  backgroundColor: provisioningJobs
                    ? "rgba(245, 158, 11, 0.1)"
                    : "rgba(16, 185, 129, 0.1)",
                }}
              >
                {provisioningJobs ? "BUSY" : "IDLE"}
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">{provisioningJobs}</p>
            <p className="text-xs text-muted-foreground">Active jobs</p>
          </div>
        </div>
      </div>
    </div>
  );
}
