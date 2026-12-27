export const config = { schedule: "12 */6 * * *" };

export default async function maintenance() {
  const response = await fetch(process.env.URL + "/api/maintenance", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.JOB_TOKEN },
    redirect: "error",
  });
  if (!response.ok) throw new Error("Maintenance failed: " + response.status);
}
