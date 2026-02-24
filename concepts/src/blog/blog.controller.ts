import { Controller, Get, Param } from '@nestjs/common';
import { BlogService } from './blog.service';


//  /blog--> findAll method from blog service
//  /blog/:id --> findById method from blog service
//  /blog/by-unique-key/:id --> findByUniqueKey method from blog service


@Controller('blog')
export class BlogController {
    constructor(private readonly BlogService:BlogService){}
    @Get()
    findAll(){
        return this.BlogService.findAll()
    }
    @Get(':id')
    findById(@Param('id')id:string){
        return this.BlogService.findById(+id)
    }
    //  /blog/by-unique-key/:id 
    @Get('by-unique-key/:key')
    findByBlogUniqueKey(@Param('key')key:string){
        return this.BlogService.findByUniqueKey(key)
    }
    
    

}
