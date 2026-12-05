// Attribute library — value lists per product type, through the dashboard proxy.

import axios from 'axios'

/** `{ library: { [type]: { sizes, frames, specs: { [field]: string[] } } }, types: [{ key, label, specs, addonGroups }] }` */
export const getAttributes = async () => {
  const response = await axios.get('/api/admin/attributes')

  return { library: response.data?.data ?? {}, types: response.data?.types ?? [] }
}

/** Saves the lists of the types sent and returns the whole saved library. */
export const saveAttributes = async library => {
  const response = await axios.put('/api/admin/attributes', library)

  return response.data?.data ?? {}
}
