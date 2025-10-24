import { Router } from "express";
import { userRoutes } from "./app/modules/user/user.route";
import { authRoutes } from "./app/modules/auth/auth.route";
import { categoryRoutes } from "./app/modules/category/category.route";
import { subcategoryRoutes } from "./app/modules/subcategory/subcategory.route";
import { brandRoutes } from "./app/modules/brand/brand.route";
import { blogCategoryRoutes } from "./app/modules/blogCategory/blogCategory.route";
import { blogRoutes } from "./app/modules/blog/blog.route";
import { productRoutes } from "./app/modules/product/product.route";
import { sliderRoutes } from "./app/modules/slider/slider.route";
import { othersImageRoutes } from "./app/modules/othersImage/othersImage.route";

export const routes = Router();

const allRoutes = [
  {
    path: "/user",
    route: userRoutes,
  },
  {
    path: "/auth",
    route: authRoutes,
  },
  {
    path: "/categories",
    route: categoryRoutes,
  },
  {
    path: "/subcategories",
    route: subcategoryRoutes,
  },
  {
    path: "/brands",
    route: brandRoutes,
  },
  {
    path: "/blog-categories",
    route: blogCategoryRoutes,
  },
  {
    path: "/blogs",
    route: blogRoutes,
  },
  {
    path: "/products",
    route: productRoutes, 
  },
  {
    path: "/sliders",
    route: sliderRoutes,
  },
  {
    path: "/others-images",
    route: othersImageRoutes,
  },
];

allRoutes.forEach(({ path, route }) => routes.use(path, route));
