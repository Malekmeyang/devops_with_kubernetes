- **2.5:** [Release 2.5](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.5) — [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.5/manifests)
- **2.6:** [Release 2.6](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.6) — [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.6/manifests)
- **2.7:** [Release 2.7](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.7) — [pingpong](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.7/pingpong) | [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.7/manifests)
- **2.8:** [Release 2.8](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.8) — [todo-backend](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.8/todo-backend) | [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.8/manifests)
- **2.9:** [Release 2.9](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.9) — [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.9/manifests)
- **2.10:** [Release 2.10](https://github.com/Malekmeyang/devops_with_kubernetes/releases/tag/2.10) — [todo-backend](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.10/todo-backend) | [manifests](https://github.com/Malekmeyang/devops_with_kubernetes/tree/2.10/manifests)

## Exercise 3.9: DBaaS vs DIY

### DBaaS (Google Cloud SQL)

**Pros**
- Easy to get started: you create the database in Google Cloud and connect your app to it.
- Google takes care of updates, monitoring and keeping the database running.
- Backups are automatic and restoring is simple.

**Cons**
- Costs more, since you pay for the managed service.
- Setting up permissions and the connection can be a bit confusing at first.
- Less control over how the database runs.

### DIY (StatefulSet + PersistentVolumeClaim)

**Pros**
- Cheaper for small projects, because you mostly just pay for disk space.
- Full control, and the database runs inside the same cluster as the app.
- Works on any Kubernetes cluster, not just Google Cloud.

**Cons**
- More work to set up, since you write all the configuration yourself.
- You have to handle updates, monitoring and fixing problems yourself.
- Backups don't happen automatically. You have to set them up and test that restoring actually works.

### Conclusion
Cloud SQL is better for real production apps, where reliability and easy backups are worth paying for. Running the database yourself is fine for learning and small projects, if you're okay with doing the maintenance and backups yourself.
