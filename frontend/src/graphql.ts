const endpoint = import.meta.env.VITE_GRAPHQL_URL ?? '/graphql'

type GraphQLResponse<T> = {
  data?: T
  errors?: Array<{ message: string }>
}

export async function graphqlRequest<T>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string | null,
): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  })

  const result = (await response.json()) as GraphQLResponse<T>
  if (!response.ok || result.errors?.length) {
    throw new Error(result.errors?.[0]?.message ?? `Request failed with status ${response.status}`)
  }
  if (!result.data) throw new Error('The API returned no data')
  return result.data
}

export const shipmentFields = `
  id shipmentId shipperName carrierName pickupLocation deliveryLocation trackingDate
  rate cargo driver status eta priority currentLocation progress description flagged
  createdAt updatedAt
`
