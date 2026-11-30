export async function readApi<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : 'Falha na comunicação com o servidor. Tente novamente.');
  }
  if (data === null) throw new Error('O servidor retornou uma resposta vazia.');
  return data;
}
