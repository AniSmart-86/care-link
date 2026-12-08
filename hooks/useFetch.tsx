import { useState } from "react";
import { toast } from "sonner";

function useFetch<TArgs extends unknown[], TResult>(
    cb: (...args: TArgs) => Promise<TResult>
) {
    const [data, setData] = useState<TResult | undefined>(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<unknown>(null);

    const fn = async (...args: TArgs): Promise<TResult | undefined> => {
        setLoading(true);
        setError(null);
        try {
            const response = await cb(...args);
            setData(response);
            return response;
        } catch (error: unknown) {
            setError(error);
            const message = error instanceof Error ? error.message : "An error occurred";
            toast.error(message);
            console.error("Error in useFetch:", error);
            return undefined;
        } finally {
            setLoading(false);
        }
    };

    return { data, loading, error, fn, setData, setLoading, setError };
}

export default useFetch;