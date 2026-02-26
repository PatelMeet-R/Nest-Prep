import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { jwtAuthGuard } from 'src/auth/jwt-auth.gaurd';
import { DestinationsService } from './destinations.service';
import { CreateDestinationDto } from './dto/create-destination.dto';
import { UpdateDestinationDto } from './dto/update-destination.dto';
//  creating new dest
// fetching all desc
// delete , update --> gaurds needed
@Controller('destinations')
@UseGuards(jwtAuthGuard)
export class DestinationsController {
  constructor(private readonly destinationService: DestinationsService) {}

  @Get()
  findAll(@Request() req) {
    return this.destinationService.findAll(req.user.userId);
  }

  @Post()
  create(@Request() req, @Body() createDestinationDto: CreateDestinationDto) {
    return this.destinationService.create(
      req.user.userId,
      createDestinationDto,
    );
  }

  @Get(':id')
  findByDestinationId(@Request() req, @Param('id') id: string) {
    return this.destinationService.findByDestinationId(req.user.userId, +id);
  }
  @Patch(':id')
  update(
    @Request() req,
    @Param('id') id: string,
    @Body() updateDestinationDto: UpdateDestinationDto,
  ) {
    return this.destinationService.updateDestination(
      req.user.userId,
      +id,
      updateDestinationDto,
    );
  }

  @Delete('id')
  removeDestination(@Request() req, @Param('id') id: string) {
    return this.destinationService.removeDestination(req.user.userId, +id);
  }
}
