# Architecture Document — AI Task Processing Platform

## System Overview

The platform is a MERN-stack application with a Python background worker, deployed on Kubernetes via Argo CD. Users can register, log in, create text-processing tasks, and view real-time status and results.

---

## Architecture Diagram

```
Browser (React)
     |
     v
[Ingress / nginx]
     |         \
[Frontend]   [Backend API (Node.js/Express)]
                  |              |
             [MongoDB]       [Redis Queue]
                                  |
                           [Worker (Python)]
                                  |
                             [MongoDB]
```

---

## 1. Worker Scaling Strategy

**Horizontal Scaling via Kubernetes Replicas**

Workers are stateless consumers of the Redis queue. To scale:

- Increase `replicas` in `worker.yaml` (e.g., 2 → 10).
- Each worker independently runs `BRPOP` on the Redis queue — Redis guarantees exactly-one delivery per job.
- Workers can be scaled automatically with a Horizontal Pod Autoscaler (HPA) based on Redis queue length using a custom metrics adapter (e.g., KEDA - Kubernetes Event-Driven Autoscaling).

**KEDA ScaledObject Example:**
```yaml
triggers:
  - type: redis
    metadata:
      listName: task_queue
      listLength: "10"   # Scale up when queue > 10 items
```

This means: if there are 100 pending tasks, KEDA will auto-scale workers to 10 replicas.

---

## 2. Handling High Task Volume (100k Tasks/Day)

100k tasks/day = ~1.15 tasks/second average, with possible burst peaks.

**Strategy:**

| Layer        | Approach |
|-------------|----------|
| **Redis Queue** | Acts as a buffer absorbing burst traffic. Tasks are enqueued instantly with O(1) time. |
| **Workers** | Auto-scale to ~10–20 replicas during peak hours with KEDA. |
| **MongoDB** | Compound indexes on `{ user: 1, createdAt: -1 }` and `{ status: 1 }` ensure fast queries even at millions of records. |
| **Backend API** | Stateless, scale to 3+ replicas behind the ingress load balancer. |
| **Rate Limiting** | Express rate-limiter prevents API abuse (100 req/15min per IP). |

Estimated capacity: 10 workers × 50 tasks/min each = 500 tasks/min = 720k tasks/day — well above the 100k requirement.

---

## 3. Database Indexing Strategy

```js
// Task collection indexes
taskSchema.index({ user: 1, createdAt: -1 });  // List tasks per user, newest first
taskSchema.index({ status: 1 });               // Admin queries by status
```

**Why these indexes:**
- `user + createdAt`: Every GET /tasks query filters by user and sorts by date. Without this index, MongoDB would scan the entire collection.
- `status`: Useful for monitoring dashboards showing all pending/failed tasks.

**Future additions for scale:**
- TTL index to auto-delete old completed tasks after 30 days.
- Partial index on `status: 'pending'` for worker health-check queries.

---

## 4. Handling Redis Failure

Redis is a single point of failure for the queue. Mitigation strategies:

| Approach | Detail |
|---------|--------|
| **Redis Sentinel** | 1 master + 2 replicas with automatic failover. Reconnection handled by `redis-py`'s retry logic. |
| **Persistence** | Enable `AOF` (Append-Only File) persistence so queue survives Redis restarts. |
| **Worker Retry Loop** | Worker has a `try/except ConnectionError` with 5-second retry loop — it does not crash on Redis disconnect. |
| **Task Status Fallback** | Tasks remain in `pending` status in MongoDB. On Redis recovery, an admin script can re-enqueue them. |
| **Circuit Breaker** | If Redis is down, the backend API returns a 503 error instead of hanging. |

---

## 5. Staging and Production Environments

Using **Kustomize overlays** structure:

```
k8s/
  base/         ← shared manifests
  overlays/
    staging/    ← lower replicas, debug logging
    prod/       ← higher replicas, prod secrets
```

**Argo CD Apps:**
- `ai-task-platform-staging` → watches `overlays/staging` branch
- `ai-task-platform-prod`    → watches `overlays/prod` branch (manual sync gate)

**Workflow:**
1. Developer pushes to `main` → CI builds images, tags with git SHA.
2. CI updates `overlays/staging` image tags → Argo CD auto-syncs staging.
3. QA approves → manually promote image tag to `overlays/prod` → Argo CD deploys to prod.

**Secrets:**
- Use **Sealed Secrets** (Bitnami) or **External Secrets Operator** with AWS Secrets Manager / Vault.
- Never commit plain secrets to the repo.

---

## Security Summary

- Passwords hashed with bcrypt (salt rounds: 12).
- JWT tokens expire in 7 days.
- Helmet.js adds security headers (XSS, CSRF, HSTS).
- Rate limiting: 100 requests per 15 minutes per IP.
- Non-root users in all Docker containers.
- No secrets in source code — all from environment variables or K8s Secrets.
