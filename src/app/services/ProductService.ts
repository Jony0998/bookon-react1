
import axios from "axios";
import { serverApi } from "../../lib/config";
import { BookSuggestion, ForYou, Product, ProductInquiry, RecommendedBook } from "../../lib/types/product";

class ProductService {
    private readonly path: string;

    constructor() {
        this.path = serverApi;
    }
    
 public async getProducts(input: ProductInquiry): Promise<Product[]> {
   try {
 
     const params: Record<string, string | number> = {
       order: input.order,
       page: input.page,
       limit: input.limit,
     };
     if (input.productCollection) params.productCollection = input.productCollection;
     if (input.productLanguage) params.productLanguage = input.productLanguage;
     if (input.shelf) params.shelf = input.shelf;
     if (input.search) params.search = input.search;

     // axios encodes params, so "&", "#" or "+" in a search term are safe
     const result = await axios.get(`${this.path}/product/all`, { params });
     return result.data;
   } catch(err) {
      console.log("Error, getProduct:", err)
      throw err; 
   }
 }

 /** As-you-type suggestions (up to 6 books); `signal` cancels a stale request */
 public async suggest(query: string, signal?: AbortSignal): Promise<BookSuggestion[]> {
   const result = await axios.get(`${this.path}/product/suggest`, { params: { q: query }, signal });
   return result.data;
 }

 /** "Similar books", each with the reason it is shown */
 public async getSimilar(productId: string, limit = 8): Promise<RecommendedBook[]> {
   const result = await axios.get(`${this.path}/product/${productId}/similar`, { params: { limit } });
   return result.data;
 }

 /** "For you": the account's history (cookie) plus books this browser viewed */
 public async getRecommended(seeds: string[], limit = 8): Promise<ForYou> {
   const params: Record<string, string | number> = { limit };
   if (seeds.length) params.seeds = seeds.join(",");
   const result = await axios.get(`${this.path}/product/recommended`, { params, withCredentials: true });
   return result.data;
 }

 /** "Tell me when it's back" for a sold-out book; guests pass an email */
 public async notifyMe(productId: string, lang: string, email?: string): Promise<{ subscribed: boolean; email: string }> {
   const result = await axios.post(`${this.path}/product/${productId}/notify-me`, { lang, ...(email ? { email } : {}) }, { withCredentials: true });
   return result.data;
 }

 public async getProduct(productId: string): Promise<Product> {
     try {
       const url = `${this.path}/product/${productId}`;
       const result = await axios.get(url, {withCredentials: true });
       return result.data;
     } catch(err) {
        console.log("Error, getProduct:", err);
        throw err;
     }
 }

 public async checkLiked(productId: string): Promise<boolean> {
   try {
     const url = `${this.path}/product/like-check`;
     const result = await axios.get(url, { params: { productId }, withCredentials: true });
     return result.data.liked;
   } catch(err) {
     return false;
   }
 }

 /** Books the signed-in member liked (wishlist) */
 public async getLikedProducts(): Promise<Product[]> {
   const result = await axios.get(`${this.path}/product/liked`, { withCredentials: true });
   return result.data;
 }

 public async likeProduct(productId: string): Promise<Product> {
   try {
     const url = `${this.path}/product/like`;
     const result = await axios.post(url, { productId }, { withCredentials: true });
     return result.data;
   } catch(err) {
     console.log("Error, likeProduct:", err);
     throw err;
   }
 }

};


export default ProductService;